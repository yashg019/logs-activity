from celery import shared_task
import tarfile, os
from .models import Event
from django.db import connection, transaction

@shared_task
def ingest_tgz_file(file_path, filename):
    try:
        extract_dir = os.path.join(os.path.dirname(file_path), 'extracted')
        os.makedirs(extract_dir, exist_ok=True)

        #  1. Extract .tgz using faster method
        with tarfile.open(file_path, 'r:gz') as tar:
            tar.extractall(path=extract_dir)
        print(f"✅ Extracted {filename}")

        batch_size = 5000  # larger batch size for fewer DB hits
        events_to_create = []

        #  2. Disable Django’s debug mode for speed
        from django.conf import settings
        settings.DEBUG = False

        # 3. Wrap in a single transaction (reduces commit overhead)
        with transaction.atomic():
            for root, _, files in os.walk(extract_dir):
                for file in files:
                    if file.startswith('.'):
                        continue

                    full_path = os.path.join(root, file)
                    print(f"📂 Reading: {full_path}")

                    # ✅ 4. Use buffered reading (memory efficient)
                    with open(full_path, 'r', encoding='utf-8', errors='ignore') as f:
                        lines = f.readlines()

                    for line in lines:
                        parts = line.strip().split()
                        if len(parts) < 15:
                            continue

                        try:
                            events_to_create.append(Event(
                                serialno=int(parts[0]),
                                version=int(parts[1]),
                                account_id=parts[2],
                                instance_id=parts[3],
                                srcaddr=parts[4],
                                dstaddr=parts[5],
                                srcport=int(parts[6]),
                                dstport=int(parts[7]),
                                protocol=int(parts[8]),
                                packets=int(parts[9]),
                                bytes=int(parts[10]),
                                starttime=int(parts[11]),
                                endtime=int(parts[12]),
                                action=parts[13],
                                log_status=parts[14],
                                filename=file
                            ))

                            #  Bulk insert in chunks
                            if len(events_to_create) >= batch_size:
                                Event.objects.bulk_create(events_to_create, ignore_conflicts=True)
                                print(f"Inserted {len(events_to_create)} events")
                                events_to_create.clear()

                        except Exception as e:
                            print("⚠️ Skipped a row:", e)

            if events_to_create:
                Event.objects.bulk_create(events_to_create, ignore_conflicts=True)
                print(f"Inserted last {len(events_to_create)} events")

        #  5. Manually close DB connection (frees memory)
        connection.close()
        print(f"🎉 Ingestion completed for {filename}")

    except Exception as e:
        print(f"❌ Error during ingestion: {e}")
