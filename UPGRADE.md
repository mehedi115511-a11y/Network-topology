# LinkView 8 • Existing VPS only

Back up /var/lib/linkview, /etc/linkview.env and the separate vendor data privately. Keep router.key with encrypted backups. Keep the admin console restricted. Do not run a fresh installation.

Before updating from v5–v7, run this once on the VPS.

    sudo /opt/linkview/env/bin/python -m pip install cryptography librouteros==3.4.1
    sudo -u linkview /opt/linkview/env/bin/python -c 'import cryptography.fernet,librouteros; print("Ready")'

Only after Ready, open Admin tools → Git Safe Update (Settings on v8). Use the installed HTTPS repository URL ending in .git. Leave token blank for a public repo. Confirm with your master password. Check sudo journalctl -u linkview -n 20 and sudo bash verify-ip.sh from the original checkout. Refresh the browser.

Use Settings → System username & password to replace the initial login. Change any exposed credentials. Links are shortcuts. Monitoring API tokens use the HTTPS endpoints in /etc/linkview.env. Save WhatsApp separately.

Add a MikroTik with a reachable host and TCP port. Click the selected router → MikroTik API. Use the actual API address, not WinBox. Use API-SSL with valid server certificate (default 8729), REST HTTPS, or non-TLS API only inside your encrypted VPN on a private IPv4. Supply a dedicated read-only account with appropriate API access. The master reads the router directly. Zabbix configuration is independent. TCP reachability does not prove authentication.

Onboard radios in UISP. After sync choose MikroTik → Assign UISP radio. Unknown product families are excluded. A radio stays locked until the admin explicitly removes the mapping in Master. This does not delete the UISP record. Existing legacy child records are retained. Offline demos in the repository show the earlier interface.
