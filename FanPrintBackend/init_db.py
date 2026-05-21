import os
import sys
import psycopg2
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

# Load .env manually
env_path = BASE_DIR / '.env'
if env_path.exists():
    with open(env_path, 'r') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                key, val = line.split('=', 1)
                os.environ[key.strip()] = val.strip()

db_name = os.environ.get('DB_NAME', 'fanprint')
db_user = os.environ.get('DB_USER', 'postgres')
db_password = os.environ.get('DB_PASSWORD', 'postgres')
db_host = os.environ.get('DB_HOST', '127.0.0.1')
db_port = os.environ.get('DB_PORT', '5432')

print(f"Connecting to PostgreSQL as user '{db_user}' on {db_host}:{db_port}...")

try:
    # Connect to the default 'postgres' database first to check/create target database
    conn = psycopg2.connect(
        host=db_host,
        port=db_port,
        user=db_user,
        password=db_password,
        database='postgres'
    )
    conn.autocommit = True
    cursor = conn.cursor()
    
    # Check if database exists
    cursor.execute(f"SELECT 1 FROM pg_catalog.pg_database WHERE datname = '{db_name}';")
    exists = cursor.fetchone()
    
    if not exists:
        print(f"Database '{db_name}' does not exist. Creating it...")
        cursor.execute(f"CREATE DATABASE {db_name};")
        print(f"Database '{db_name}' successfully created.")
    else:
        print(f"Database '{db_name}' already exists.")
        
    cursor.close()
    conn.close()
    print("Database check completed successfully.")
except Exception as e:
    print(f"ERROR initializing database: {e}", file=sys.stderr)
    sys.exit(1)
