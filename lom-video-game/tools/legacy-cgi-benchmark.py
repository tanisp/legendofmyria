"""Loopback-only benchmark shim for DreamHost's CGI process and locking model."""
import fcntl
import json
import os
import resource
import subprocess
import sys
import time
from pathlib import Path

packet = json.load(sys.stdin)
folder = Path(os.environ["MYRIA_DATA_DIR"]).resolve()
if not folder.is_relative_to(Path("/tmp").resolve()):
    raise SystemExit("Use a temporary fixture directory.")
packet.pop("resource", None)
started = time.monotonic()
with (folder / "request.lock").open("a") as lock:
    fcntl.flock(lock, fcntl.LOCK_SH if packet["method"] == "GET" else fcntl.LOCK_EX)
    acquired = time.monotonic()
    result = subprocess.run([os.environ["MYRIA_BENCH_NODE"], sys.argv[1]], text=True,
                            input=json.dumps(packet), capture_output=True, check=True, timeout=8)
stats = resource.getrusage(resource.RUSAGE_CHILDREN)
reply = json.loads(result.stdout)
reply["resource"] = {"lockMs": (acquired-started)*1000,
                     "cpuMs": (stats.ru_utime+stats.ru_stime)*1000,
                     "maxRss": stats.ru_maxrss}
json.dump(reply, sys.stdout)
