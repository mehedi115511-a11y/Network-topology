#!/bin/bash
set -eu
systemctl is-active linkview nginx lv-renew.timer
ip=$(sed -n 's|^UISP_URL=https://\([0-9.]*\):9443$|\1|p' /etc/linkview.env)
test -n "$ip"
for target in 8443/health 9443/ 10443/; do
 curl --noproxy '*' --connect-timeout 5 --max-time 20 -fsS --resolve "$ip:${target%/*}:127.0.0.1" -o /dev/null -w "$target HTTP %{http_code}\n" "https://$ip:$target"
done
(cd /opt/linkview-zabbix && docker compose ps)
systemctl list-timers lv-renew.timer
