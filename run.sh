set -eu
cd "$DATA"
start(){
 (cd current; exec /opt/linkview/env/bin/gunicorn -w 1 --threads 8 --timeout 150 -b 127.0.0.1:8790 server:app) &
 pid=$!
}
if test -e switching; then
 if test -d previous; then mv current "failed-$(date +%s)" || true; mv previous current; fi
 rm switching
fi
start
while kill -0 "$pid" 2>/dev/null; do
 sleep 5
 if test -d pending; then
  kill "$pid"; wait "$pid" || true
  if test -d previous; then mv previous "old-$(date +%s)"; fi
  touch switching
  mv current previous
  mv pending current
  start
  for i in $(seq 1 12); do
   sleep 1
   if curl -fsS http://127.0.0.1:8790/health >/dev/null; then rm switching; echo "Activated $(cat current/VERSION)"; break; fi
  done
  if test -e switching; then echo "Health failed, reverting"; exit 1; fi
 fi
done
exit 1
