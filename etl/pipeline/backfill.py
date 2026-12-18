"""
Pengendali: backfill manual data hourly 153 kelurahan, bisa dihentikan dan dilanjutkan. Mode biasa mengisi semua parameter 2022-01-01 00:00 sampai 2026-11-11 23:00 WIB; mode --extra mengisi hanya parameter baru (CLOUD_AMT, cloud_cover, DPD, pm2_5) 2022-01-01 00:00 sampai 2026-11-27 23:00 WIB.

Alur file: manual → backfill.py → extract.py, load.py
Alur fungsi: main() → backfill_tasks() → yearly_slices() → extract.fetch_hourly() → split_hot_cold() → load.upsert() / load.stage_monthly_frame() → commit_chunks() → flush_dirty_months()
"""
import argparse
import itertools
import logging
import sys
from datetime import date, datetime, time as dtime, timedelta

import pandas as pd

from . import config, elevasi, extract, load, params
from .params import TableSpec

logger = logging.getLogger(__name__)

FLUSH_EVERY_CHUNKS = 10


# Daftar tugas (sumber, spec yang diambil, tujuan di ingestion_log), job, dan batas akhir untuk mode biasa, --extra, atau --visibility
def backfill_tasks(extra: bool, visibility: bool = False,
                   end_date: str | None = None) -> tuple[list[tuple[str, TableSpec, str]], str, datetime]:
    if visibility:
        tasks = [("openmeteo", params.VISIBILITY_TABLE, "hourly_visibility:ncep_gfs_global")]
        job, end = "backfill_visibility", config.VISIBILITY_BACKFILL_END
    elif extra:
        tasks = [(spec.source, spec, f"hourly_extra:{key}") for key, spec in params.EXTRA_TABLES.items()]
        job, end = "backfill_extra", config.EXTRA_BACKFILL_END
    else:
        tasks = [(source, params.get_spec(source), "backfill_chunk") for source in params.SOURCES]
        job, end = "backfill", config.BACKFILL_END
    if end_date:
        end = datetime.combine(date.fromisoformat(end_date), dtime(23, 0), tzinfo=config.WIB)
    return tasks, job, end


# Memotong rentang per tahun WIB (1 Jan 00:00 sampai 31 Des 23:00), dipangkas ke start..end
def yearly_slices(start: datetime, end: datetime) -> list[tuple[datetime, datetime]]:
    slices = [(max(start, datetime(y, 1, 1, 0, tzinfo=config.WIB)), min(end, datetime(y, 12, 31, 23, tzinfo=config.WIB)))
              for y in range(start.year, end.year + 1)]
    return [(s, e) for s, e in slices if s <= e]


# Memisahkan baris sejak cutoff_date 00:00 WIB (Postgres) dari baris yang lebih tua (Parquet)
def split_hot_cold(df: pd.DataFrame, spec: TableSpec, cutoff_date: date) -> tuple[pd.DataFrame, pd.DataFrame]:
    if df.empty:
        return df.copy(), df.copy()
    cutoff = pd.Timestamp(datetime.combine(cutoff_date, dtime.min, tzinfo=config.WIB))
    is_hot = pd.to_datetime(df["waktu"], utc=True) >= cutoff
    return df[is_hot].reset_index(drop=True), df[~is_hot].reset_index(drop=True)


# Memisahkan baris untuk Postgres (>= min(pg_min, cutoff)) dan Parquet (<= archive_max atau < hot_floor)
def split_hot_cold_overwrite(df: pd.DataFrame, pg_min: pd.Timestamp | None, archive_max: pd.Timestamp | None,
                             cutoff_date: date) -> tuple[pd.DataFrame, pd.DataFrame]:
    if df.empty:
        return df.copy(), df.copy()
    cutoff = pd.Timestamp(datetime.combine(cutoff_date, dtime.min, tzinfo=config.WIB))
    hot_floor = min(pg_min, cutoff) if pg_min is not None else cutoff
    t = pd.to_datetime(df["waktu"], utc=True)
    is_hot = t >= hot_floor
    is_cold = (t <= archive_max) | (~is_hot) if archive_max is not None else (~is_hot)
    return df[is_hot].reset_index(drop=True), df[is_cold].reset_index(drop=True)


# Membaca semua potongan berstatus success milik job ini dari ingestion_log
def completed_chunks(conn, job: str) -> set[tuple[str, str, int, datetime, datetime]]:
    with conn.cursor() as cur:
        cur.execute("SELECT sumber, tujuan, kelurahan_id, rentang_mulai, rentang_akhir FROM ingestion_log WHERE job = %s "
                    "AND status = 'success' AND granularitas = 'hourly'", (job,))
        done = set(cur.fetchall())
    conn.commit()
    return done


# Menghitung jumlah potongan, request NASA, dan bobot Open-Meteo per endpoint, total dan yang tersisa
def estimate_backfill(kel_ids: list[int], slices: list[tuple[datetime, datetime]], done: set,
                      tasks: list[tuple[str, TableSpec, str]]) -> dict:
    est = {"potongan": 0, "selesai": 0, "nasa_request": 0, "nasa_request_sisa": 0, "om_panggilan": 0,
           "om_panggilan_sisa": 0, "om_bobot": 0.0, "om_bobot_sisa": 0.0, "om_bobot_sisa_endpoint": {}}
    for (source, spec, tujuan), (s, e), kel_id in itertools.product(tasks, slices, kel_ids):
        d0, d1 = extract.utc_dates(s, e)
        is_done = (source, tujuan, kel_id, s, e) in done
        est["potongan"] += 1
        est["selesai"] += is_done
        if source == "nasa":
            n = len(extract._date_chunks(d0, d1, extract.NASA_MAX_DAYS_PER_HOURLY_REQUEST))
            est["nasa_request"] += n
            est["nasa_request_sisa"] += 0 if is_done else n
            continue
        for endpoint in spec.endpoints:
            w = extract.call_weight(1, (d1 - d0).days + 1, len(spec.params_for(endpoint)))
            est["om_panggilan"] += 1
            est["om_bobot"] += w
            if not is_done:
                label = extract.ENDPOINT_LABEL[endpoint]
                est["om_panggilan_sisa"] += 1
                est["om_bobot_sisa"] += w
                est["om_bobot_sisa_endpoint"][label] = est["om_bobot_sisa_endpoint"].get(label, 0.0) + w
    est["om_hari_kuota_sisa"] = est["om_bobot_sisa"] / config.OPENMETEO_LIMIT_DAY
    return est


# Mencari file pending yang belum terunggah, misalnya karena run sebelumnya terhenti saat mengunggah
def unflushed_months() -> set[tuple[str, str, str]]:
    return {(path.parts[-4], path.parts[-3], path.stem)
            for path in (config.WORK_DIR / "parquet_pending").glob("*/hourly/*/*.parquet")}


# Mencari file pending overwrite yang belum terunggah
def unflushed_overwrite_months() -> set[tuple[str, str, str]]:
    return {(path.parts[-4], path.parts[-3], path.stem)
            for path in (config.WORK_DIR / "parquet_pending_overwrite").glob("*/hourly/*/*.parquet")}


# Mengunggah file pending lewat upsert_monthly_parquet() atau overwrite_monthly_parquet(), lalu menghapus file pending
def flush_dirty_months(conn, storage_client: load.SupabaseStorageClient, dirty_months: set[tuple[str, str, str]],
                       job: str = "backfill_flush", overwrite_cols: list[str] | None = None) -> None:
    for source, granularity, ym in sorted(dirty_months):
        spec = params.get_spec(source)
        pending_path = (load.local_pending_overwrite_path(source, granularity, ym)
                        if overwrite_cols else load.local_pending_path(source, granularity, ym))
        if pending_path.exists():
            log_id = load.log_start(conn, job, source, granularity, None, None, None, f"storage:{ym}")
            try:
                pending = load.parquet_bytes_to_dataframe(pending_path.read_bytes(), spec)
                if overwrite_cols:
                    info = storage_client.overwrite_monthly_parquet(spec, ym, pending, overwrite_cols)
                else:
                    info = storage_client.upsert_monthly_parquet(spec, ym, pending)
                load.simpan_ringkasan(conn, spec, ym, info["frame"])
                load.log_finish(conn, log_id, "success", jumlah_baris=info["after_rows"])
            except KeyboardInterrupt:
                load.log_finish(conn, log_id, "aborted", pesan_error="dihentikan manual saat mengunggah; file pending "
                                                                     "tetap ada dan diunggah ulang pada run berikutnya")
                raise
            except Exception as exc:
                load.log_finish(conn, log_id, "failed", pesan_error=str(exc))
                raise
            pending_path.unlink()
        dirty_months.discard((source, granularity, ym))


# Menjalankan --estimate-only, atau mengambil setiap potongan (tugas, tahun, kelurahan) yang belum success
def main(argv: list[str] | None = None) -> int:
    config.setup_logging()
    p = argparse.ArgumentParser(description="Backfill data hourly 153 kelurahan (bisa dilanjutkan)")
    p.add_argument("--start-date", type=str, default=config.START_DATE.isoformat(), help="Tanggal mulai (WIB)")
    p.add_argument("--kelurahan-ids", type=str, default=None, help="Daftar kelurahan_id dipisah koma, mis. 1,2")
    p.add_argument("--estimate-only", action="store_true", help="Hanya tampilkan perkiraan kuota dan durasi")
    p.add_argument("--extra", action="store_true",
                   help="Hanya parameter baru (CLOUD_AMT, cloud_cover, DPD, pm2_5) sampai 2026-11-27 23:00 WIB")
    p.add_argument("--visibility", action="store_true",
                   help="Ambil ulang visibility (models=ncep_gfs_global) dan timpa kolom visibility (m)")
    p.add_argument("--end-date", type=str, default=None, help="Tanggal akhir (YYYY-MM-DD, WIB)")
    args = p.parse_args(argv)
    if args.extra and args.visibility:
        p.error("--extra dan --visibility tidak dapat digabung")

    tasks, job, end = backfill_tasks(args.extra, args.visibility, args.end_date)
    cutoff_date = datetime.now(config.WIB).date() - timedelta(days=config.HOT_DAYS)
    kel_ids = [int(x) for x in args.kelurahan_ids.split(",") if x.strip()] if args.kelurahan_ids else None
    kel_df = load.load_kelurahan(kel_ids)
    start = datetime.combine(date.fromisoformat(args.start_date), dtime.min, tzinfo=config.WIB)
    slices = yearly_slices(start, end)

    if args.estimate_only:
        with load.connect() as conn:
            done = completed_chunks(conn, job)
        est = estimate_backfill(kel_df["kelurahan_id"].tolist(), slices, done, tasks)
        logger.info("[%s] Rentang %s s.d. %s WIB, %d kelurahan x %d potongan tahun x %d tugas, cutoff lapis panas %s 00:00 WIB",
                    job, start.strftime("%Y-%m-%d %H:%M"), end.strftime("%Y-%m-%d %H:%M"), len(kel_df),
                    len(slices), len(tasks), cutoff_date)
        logger.info("Potongan: %d total, %d sudah selesai, %d tersisa", est["potongan"], est["selesai"],
                    est["potongan"] - est["selesai"])
        logger.info("NASA POWER: %d request (sisa %d)", est["nasa_request"], est["nasa_request_sisa"])
        logger.info("Open-Meteo: %d panggilan, bobot %.1f (sisa %d panggilan, bobot %.1f = %.2f hari kuota %d/hari, "
                    "minimal %.1f jam pada batas %d/jam)", est["om_panggilan"], est["om_bobot"], est["om_panggilan_sisa"],
                    est["om_bobot_sisa"], est["om_hari_kuota_sisa"], config.OPENMETEO_LIMIT_DAY,
                    est["om_bobot_sisa"] / config.OPENMETEO_LIMIT_HOUR, config.OPENMETEO_LIMIT_HOUR)
        logger.info("Sisa bobot Open-Meteo per endpoint: %s",
                    {k: round(v, 1) for k, v in est["om_bobot_sisa_endpoint"].items()})
        return 0

    config.acquire_run_lock(job)
    storage_client = load.SupabaseStorageClient()
    storage_client.ensure_bucket()
    dirty_months: set[tuple[str, str, str]] = set()
    awaiting_flush: list[tuple[int, int]] = []
    processed = 0
    stopped_by: Exception | None = None
    flush_job = f"{job}_flush"
    overwrite_cols = list(params.VISIBILITY_TABLE.value_cols) if args.visibility else None

    # Memanggil flush_dirty_months() lalu menandai success potongan yang datanya ikut terunggah
    def commit_chunks(final: bool = False) -> None:
        try:
            flush_dirty_months(conn, storage_client, dirty_months, flush_job, overwrite_cols=overwrite_cols)
        except BaseException as exc:
            # Jika unggahan terakhir gagal, potongannya dicatat failed/aborted agar diambil ulang pada run berikutnya.
            if final:
                status = "aborted" if isinstance(exc, KeyboardInterrupt) else "failed"
                for log_id, _ in awaiting_flush:
                    load.log_finish(conn, log_id, status, pesan_error=f"data belum terunggah ke Storage: {exc!r}")
                awaiting_flush.clear()
            raise
        for log_id, n_rows in awaiting_flush:
            load.log_finish(conn, log_id, "success", jumlah_baris=n_rows)
        awaiting_flush.clear()

    logger.info("========== Run %s mulai ==========", job)
    with load.connect() as conn:
        load.prepare(conn)
        leftover = unflushed_overwrite_months() if args.visibility else unflushed_months()
        if leftover:
            logger.info("Mengunggah %d file pending yang belum terunggah dari run sebelumnya", len(leftover))
            flush_dirty_months(conn, storage_client, leftover, flush_job, overwrite_cols=overwrite_cols)
        pg_min, archive_max = (load.hot_cold_bounds(conn, params.OPENMETEO_HOURLY)
                               if args.visibility else (None, None))
        elev_updated: set[str] = set()
        try:
            for (source, spec, tujuan), (s, e) in itertools.product(tasks, slices):
                full_spec = params.get_spec(source)
                granularity = spec.granularity
                for r in kel_df.itertuples(index=False):
                    kel_id = int(r.kelurahan_id)
                    if load.checkpoint_done(conn, source, granularity, kel_id, s, e, tujuan):
                        continue
                    log_id = load.log_start(conn, job, source, granularity, kel_id, s, e, tujuan)
                    try:
                        if args.visibility:
                            df, elev = extract.fetch_visibility_hourly(kel_id, float(r.latitude), float(r.longitude),
                                                                       s, e, spec)
                            if r.kode_kel not in elev_updated:
                                elevasi.perbarui_elevasi(
                                    conn, [("kelurahan", r.kode_kel, "openmeteo", "historical_forecast",
                                            "visibility (m)", elev)])
                                elev_updated.add(r.kode_kel)
                            hot_df, cold_df = split_hot_cold_overwrite(df, pg_min, archive_max, cutoff_date)
                            if not hot_df.empty:
                                load.overwrite_columns(conn, full_spec, hot_df, overwrite_cols)
                            if not cold_df.empty:
                                for ym, grp in cold_df.groupby(load.month_key(cold_df, spec)):
                                    load.stage_overwrite_frame(grp, full_spec, str(ym), overwrite_cols)
                                    dirty_months.add((source, granularity, str(ym)))
                        else:
                            df = extract.fetch_hourly(source, kel_id, float(r.latitude), float(r.longitude), s, e, spec)
                            hot_df, cold_df = split_hot_cold(df, spec, cutoff_date)
                            if not hot_df.empty:
                                load.upsert(conn, spec, hot_df)
                            if not cold_df.empty:
                                for ym, grp in cold_df.groupby(load.month_key(cold_df, spec)):
                                    load.stage_monthly_frame(grp, full_spec, str(ym))
                                    dirty_months.add((source, granularity, str(ym)))
                        awaiting_flush.append((log_id, len(df)))
                    except extract.BudgetExceededError as exc:
                        load.log_finish(conn, log_id, "skipped", pesan_error=str(exc))
                        logger.warning("Kuota harian/per jam Open-Meteo habis, backfill berhenti. Lanjutkan besok: %s", exc)
                        stopped_by = exc
                        break
                    except extract.RateLimitError as exc:
                        load.log_finish(conn, log_id, "failed", pesan_error=str(exc))
                        logger.error("API menolak karena batas kuota (HTTP 429), backfill berhenti: %s", exc)
                        stopped_by = exc
                        break
                    except KeyboardInterrupt:
                        load.log_finish(conn, log_id, "aborted", pesan_error="dihentikan manual sebelum potongan selesai")
                        raise
                    except Exception as exc:
                        load.log_finish(conn, log_id, "failed", pesan_error=str(exc))
                        raise
                    processed += 1
                    logger.info("[%s] %s kel=%d (%s..%s WIB): total=%d (hot=%d, cold=%d)",
                                job, tujuan if (args.extra or args.visibility) else f"{source}/{granularity}", kel_id,
                                s.strftime("%Y-%m-%d %H:%M"), e.strftime("%Y-%m-%d %H:%M"),
                                len(df), len(hot_df), len(cold_df))
                    if len(awaiting_flush) >= FLUSH_EVERY_CHUNKS:
                        commit_chunks()
                commit_chunks()
                if stopped_by:
                    break
        except KeyboardInterrupt:
            logger.warning("Dihentikan manual; menyelesaikan unggahan %d potongan yang sudah diambil. "
                           "Kirim SIGINT sekali lagi untuk berhenti tanpa menunggu.", len(awaiting_flush))
            raise
        finally:
            commit_chunks(final=True)

    logger.info("Backfill selesai untuk run ini. Potongan baru diproses: %d", processed)
    return 1 if isinstance(stopped_by, extract.RateLimitError) else 0


if __name__ == "__main__":
    sys.exit(main())
