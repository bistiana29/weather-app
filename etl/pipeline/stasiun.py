"""
Pengendali: mengambil data daily NASA POWER dan Open-Meteo di titik 3 stasiun BMKG ke Postgres, untuk validasi sumber.

Alur file: manual → stasiun.py → extract.py, load.py, elevasi.py
Alur fungsi: main() → load.load_stasiun_csv() → sync_stasiun() → load.checkpoint_done() (--extra) → run() → extract.fetch_daily_stasiun() → load.upsert() → elevasi.simpan_elevasi()
"""
import argparse
import logging
import sys
from datetime import date

import pandas as pd

from . import config, elevasi, extract, load, params

logger = logging.getLogger(__name__)


# Menyamakan tabel stasiun_bmkg dengan isi CSV
def sync_stasiun(conn, df: pd.DataFrame) -> None:
    with conn.cursor() as cur:
        cur.executemany("""INSERT INTO stasiun_bmkg (id_wmo, nama, latitude, longitude, elevasi_m)
VALUES (%s, %s, %s, %s, %s)
ON CONFLICT (id_wmo) DO UPDATE SET nama = EXCLUDED.nama, latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude, elevasi_m = EXCLUDED.elevasi_m""",
                        [(int(r.id_wmo), r.nama, float(r.latitude), float(r.longitude), float(r.elevasi_m))
                         for r in df.itertuples()])
    conn.commit()


# Mengambil semua stasiun satu endpoint, menulis sekali lewat load.upsert(), lalu mencatat elevasi titik grid dari respons yang sama
def run(conn, spec: params.TableSpec, stasiun: pd.DataFrame, start: date, end: date,
        job: str = "stasiun", tujuan: str | None = None) -> None:
    t_start, t_end = load.day_bounds(start, end)
    log_id = load.log_start(conn, job, spec.source, spec.granularity, None, t_start, t_end, tujuan or spec.name)
    try:
        frames, elev_rows = [], []
        ep = elevasi.endpoint_name(spec, "default")
        for r in stasiun.itertuples(index=False):
            df, elev = extract.fetch_daily_stasiun(spec, int(r.id_wmo), float(r.latitude), float(r.longitude), start, end)
            frames.append(df)
            elev_rows += [("stasiun", str(r.id_wmo), spec.source, ep, c, elev) for c in spec.value_cols]
        combined = pd.concat([f for f in frames if not f.empty], ignore_index=True)
        stats = load.upsert(conn, spec, combined)
        elevasi.simpan_elevasi(conn, elev_rows)
        load.log_finish(conn, log_id, "success", jumlah_baris=len(combined))
        logger.info("[%s] %s %s (%d stasiun, %s..%s): rows=%d, inserted=%d, updated=%d, unchanged=%d",
                    job, spec.name, spec.value_cols, len(stasiun), start, end, len(combined), stats["inserted"],
                    stats["updated"], stats["unchanged"])
    except Exception as exc:
        load.log_finish(conn, log_id, "failed", pesan_error=str(exc))
        logger.exception("[%s] Gagal pada %s: %s", job, spec.name, exc)
        raise


# Membaca argumen rentang tanggal lalu memanggil run() per sumber; --extra hanya mengisi kolom baru per endpoint
def main(argv: list[str] | None = None) -> int:
    config.setup_logging()
    p = argparse.ArgumentParser(description="Data daily NASA POWER dan Open-Meteo di titik stasiun BMKG")
    p.add_argument("--start-date", type=str, default=config.STASIUN_START.isoformat())
    p.add_argument("--end-date", type=str, default=config.STASIUN_END.isoformat())
    p.add_argument("--extra", action="store_true",
                   help="Hanya kolom baru (CLOUD_AMT, cloud_cover_mean); endpoint yang sudah sukses dilewati")
    args = p.parse_args(argv)
    config.acquire_run_lock("stasiun")

    start, end = date.fromisoformat(args.start_date), date.fromisoformat(args.end_date)
    stasiun = load.load_stasiun_csv()
    if args.extra:
        tasks = [(spec, "stasiun_extra", f"daily_extra:{key}") for key, spec in params.EXTRA_STASIUN_TABLES.items()]
    else:
        tasks = [(spec, "stasiun", None) for spec in params.STASIUN_TABLES.values()]
    ok = True
    with load.connect() as conn:
        load.prepare(conn)
        sync_stasiun(conn, stasiun)
        for spec, job, tujuan in tasks:
            if tujuan and load.checkpoint_done(conn, spec.source, spec.granularity, None,
                                               *load.day_bounds(start, end), tujuan):
                logger.info("[%s] %s sudah sukses untuk %s..%s, dilewati", job, tujuan, start, end)
                continue
            # Gagalnya satu endpoint tidak membatalkan endpoint lain; exit code 1 bila ada yang gagal.
            try:
                run(conn, spec, stasiun, start, end, job, tujuan)
            except Exception:
                ok = False
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
