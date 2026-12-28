# LinkView 8 | [Upgrade an existing VPS](UPGRADE.md)

The older install and demo notes below are for reference. New downstream devices must come from UISP.

# LinkView v5

Fresh Ubuntu 24.04 x86-64 VPS: read [START-IP.md](START-IP.md) first. Run `bash start-vps.sh` for all three services. Do not run the separate domain installer on an existing installation.

# LinkView 4 • RouterOS Identity ও মডেল

ম্যাপে একটি MikroTik বাছুন। সরাসরি সংযোগের পাশের + বোতামে পরের স্তর খুলবে। প্রথমে স্থানীয় নাম ও মডেল দেখা যায়। REST সফল হলে Identity ও model স্বয়ংক্রিয়ভাবে দেখাবে। model না পেলে Board name আলাদাভাবে চিহ্নিত হয়। প্রতি ৫ মিনিটে আপডেট। ব্যর্থ হলে আগের reading ও Sync failed দেখাবে। 

RouterOS 7-এ HTTPS REST (www-ssl), বৈধ TLS certificate এবং শুধু প্রয়োজনীয় read,rest-api অধিকারসহ আলাদা account ব্যবহার করুন। VPS-এর VPN IP-তে access সীমাবদ্ধ রাখুন। WinBox, native API-SSL ও REST এক প্রোটোকল নয়। VPS থেকে VPN-এর ভেতরে router-এর নিজস্ব HTTPS hostname ব্যবহার করা ভালো। TLS hostname মিলতে হবে। নিজস্ব CA হলে ca ফিল্ডে CA PEM-এর absolute path দিন।

VPS-এ /var/lib/linkview/routers.json তৈরি করুন। owner linkview এবং permission 600 রাখুন। এটি কখনও Git-এ রাখবেন না। উদাহরণে বাম দিকে master-এর management IP এবং TCP check-এর external port আছে। সরাসরি ping হলে :0 দিন। ডান দিকে আসল REST endpoint এবং তার নিজস্ব port দিন। গোপন তথ্য শুধু VPS-এ দিন।

    {
      "192.0.2.1:21001":{"host":"mirpur.vpn.example.com","port":443,"user":"lv-reader","password":"REPLACE"},
      "10.20.2.1:0":{"host":"uttara.vpn.example.com","port":443,"user":"lv-reader","password":"REPLACE"}
    }

সেটিং বদলালে পরের sync পর্যন্ত অপেক্ষা করুন অথবা sudo systemctl restart linkview চালান। 
## Central VPN · v3
তিনটি demo HTML ডাউনলোড করে খুলুন। এগুলো independent mock-up, vendor login নয়। বাস্তব তথ্য দেবেন না। ডিভাইসের Details থেকে Pin করুন। পিন ওই ব্রাউজার ও account-এর জন্য। মোবাইলে লিস্ট কার্ড আকারে আসে।

**Forwarded TCP** — sudoedit /etc/linkview.env দিয়ে VPN_GATEWAY=192.0.2.1 এর জায়গায় নিজের সেন্ট্রাল IPv4 বসিয়ে sudo systemctl restart linkview চালান। নতুন ইনস্টলে key খালি থাকবে। Add MikroTik-এ একই gateway IP এবং প্রত্যেকের ভিন্ন বিদ্যমান external TCP port (যেমন 21001, 21002) দিন। ডুপ্লিকেট পোর্ট গ্রহণ করবে না। নতুন করে ইন্টারনেটে management port খুলবেন না। কেবল অনুমোদিত উৎস এবং VPS IP থেকে প্রয়োজনীয় সংযোগ সীমিত রাখুন। Central router-এ নিজের service-এর বদলে remote router-এই পোর্ট যাচ্ছে নিশ্চিত করুন। এ পদ্ধতি কোনো login করে না। TCP ব্যর্থ হলে forwarding বা service সমস্যাও হতে পারে। Client view তে forwarded endpoint গোপন।

**Direct VPN** — VPS-কে VPN routing দিন। প্রতিটি router-এর আলাদা remote VPN IP এবং খালি port ব্যবহার করুন। নিচের AP/radio-র জন্যও unique reachable IP ও return route দরকার। পোর্ট ফরওয়ার্ড থাকলেই AP পিং করা যায় না। এক IP-র আলাদা পোর্টের ক্ষেত্রে source mapping-এ সঠিক Existing device নাম বাছুন। Zabbix দিয়ে SNMPv3 telemetry নিলে মূল গ্রাফ Zabbix-এ দেখুন। Master শুধু reachability, available source state ও UISP signal দেখায়।

POLL_SECONDS=120 (minimum 30), SYNC_SECONDS=300 (minimum 120)। এগুলো শেষ cycle-এর পর বিরতি। চারটি সমসাময়িক probe। পরপর দুইবার failure হলে alert। প্রথম baseline নীরব। বন্ধ browser-এ poll বন্ধ, server-side monitor চালু। UISP/Zabbix-এর নিজস্ব interval আলাদাভাবে নিয়ন্ত্রণ করুন।

এক public IP-তে তিনটি আলাদা hostname ব্যবহার করুন। stack.sh এই mode দেয়। public IP:port mode স্বয়ংক্রিয় নয়। raw backend ports প্রকাশ করবেন না। একই hostname-এর cookies বিভিন্ন port-এ পাঠানো হতে পারে। দরকার হলে পৃথক hostname সহ TLS reverse proxy listener ব্যবহার করুন।
# LinkView Master 3 • এক VPS, তিনটি কনসোল

**Master-Demo.html** ফাইলটি ব্রাউজারে খুলুন। এটি ৪৫টি নমুনা ডিভাইসের অফলাইন UI। এখানে আসল পাসওয়ার্ড, নম্বর বা token দেবেন না। এটি server login বা live sync পরীক্ষা করে না। VPS-এ এই ফাইল serve করা হয় না।

## সম্পূর্ণ নতুন সার্ভারে তিনটি সফটওয়্যার
নিচের stack.sh এবং পরে দেওয়া install.sh দুটি বিকল্প। একই VPS-এ দুটো চালাবেন না। এই installer নতুন dedicated Ubuntu 24.04 x86-64 VPS-এর জন্য। বিদ্যমান production মেশিনে নয়। এটি nginx থামায়, Docker-ভিত্তিক UISP ও Zabbix 7.0 + PostgreSQL, Python master, nginx এবং TLS বসায়। আলাদা ৩টি DNS A record একই IP-তে দিন। VPS firewall-এ শুরু থেকেই SSH শুধু admin IP, HTTP 80 certificate-এর জন্য এবং HTTPS 443 প্রয়োজনীয় উৎস থেকে অনুমতি দিন। অন্য সব inbound বন্ধ রাখুন, বিশেষ করে Docker প্রকাশিত 18080/18443। 443-এ UISP device traffic অনুমতি দিন। প্রথম setup চলাকালে বাইরের কেউ যেন setup বা default login ব্যবহার করতে না পারে। Git আগে ইনস্টল রাখুন।

    git clone -b main https://github.com/OWNER/REPO.git linkview && cd linkview && sudo bash stack.sh master.example.com uisp.example.com zabbix.example.com

নিজের URL এবং তিনটি আসল domain দিন। clone URL-এ কোনো token রাখবেন না। Installer-এ DNS, vendor installer, Docker Compose plugin, HTTPS issuance ও package availability নির্ভরতা আছে। ব্যর্থ হলে আগে log ও existing services দেখুন, পুনরায় চালিয়ে ডেটা মুছবেন না।

1. দ্বিতীয় ও তৃতীয় domain-এ যথাক্রমে UISP setup আর Zabbix login শেষ করুন। Default password বদলান। Devices/Hosts নিজ নিজ সফটওয়্যারে যোগ করুন। UISP device connector-এ public domain ও 443 যাচাই করুন। Zabbix passive polling-এর জন্য Docker থেকে VPN route পরীক্ষা করুন। Active agent/trapper inbound এখানে খোলা নেই।
2. প্রথম domain-এ admin দিয়ে ঢুকে Admin tools → API tokens & WhatsApp নির্বাচন করুন। UISP_TOKEN এবং ZABBIX_TOKEN দিন। প্রয়োজনীয় hosts দেখার সর্বনিম্ন অধিকার দিন। আলাদা app login client-কে দেবেন না। Tokens ও WhatsApp config server-এ /var/lib/linkview/credentials.json ফাইলে plain text mode 600-তে থাকে। সেটি ও /etc/linkview.env encrypted backup নিন। form-এ ফাঁকা মান পুরোনো মান রেখে দেয়। token বাতিল করতে provider-এ revoke করুন।
3. Sources থেকে ৫ মিনিট অন্তর আপডেট হওয়া তালিকা দেখুন। UISP /nms/api/v2.1/devices, Zabbix /api_jsonrpc.php host.get ব্যবহৃত হয়। API host শুধুমাত্র /etc/linkview.env এ বদলানো যায়। token দেওয়ার আগে host যাচাই করুন। Admin tools-এর লিংক বদলালে শুধু shortcut বদলায়।
4. Map দিয়ে প্রথমে MikroTik root, তারপর radio, তারপর AP-র parent বাছুন। একই ডিভাইস অন্য উৎসেও থাকলে Existing device নির্বাচন করুন। Zabbix host tags lv.type (mikrotik/radio/ap/router), lv.parent (parent IP), lv.model ঐচ্ছিক। এগুলো form-এ সাজেশন দেয়। নতুন ডিভাইস admin অনুমোদন ছাড়া client-কে দেখানো হয় না। Properties দিয়ে সংযোগ বদলালে পুরো branch-এর অধিকার বদলাবে। ডিলিট বা unlink করলে মূল app-এর রেকর্ড মুছে যায় না। মূল app থেকে সরালে master-এ নিজে unlink করুন।
5. Device inventory-তে Ping এবং Source status আলাদা। Zabbix status প্রথম main interface-এর availability, সব trigger নয়। UISP signal পাওয়া গেলে দেখায়। Alarm-এর জন্য VPS থেকে ICMP-ই ব্যবহৃত হয়। শুধু VPN দিয়ে reachable IPv4 দিন। overlapping IP হলে unique routed NAT ব্যবহার করুন।
6. Git update শুধুমাত্র master-এর জন্য। UISP, PostgreSQL, Zabbix volumes ও config আলাদা করে backup ও update করতে হবে। সব integration আগে staging-এ যাচাই করুন।

# LinkView Master • VPS pilot

এই ফোল্ডারের ফাইলগুলো নিজের নিয়ন্ত্রিত GitHub repo-র main branch-এর root-এ রাখুন। একই repo-তে UISP বা Zabbix সার্ভারের ডেটা রাখবেন না। এগুলো আলাদা ইনস্টল ও আলাদা লগইন। মাস্টার read-only API দিয়ে তালিকা টানে। আগের demo data import হয় না।

## বিকল্প – শুধু master install
পরীক্ষার জন্য নতুন Ubuntu 24.04 VPS, systemd, Git, sudo এবং সব management IP-তে VPN route প্রয়োজন। নিচে নিজের URL বসান। Private repo হলে Git prompt-এ username ও read-only token দিন। URL-এ token দেবেন না।

    git clone --branch main https://github.com/OWNER/REPO.git linkview && cd linkview && sudo bash install.sh

প্রথমবার দেখানো admin password নিরাপদে রাখুন। সার্ভিস শুধু 127.0.0.1:8790 এ চলে। Secure cookie-র জন্য HTTPS লাগবে। নিজের existing reverse proxy-তে আলাদা hostname দিন। UISP-এর port বা config বদলাবেন না। উদাহরণ Caddy site block

    master.example.com {
        reverse_proxy 127.0.0.1:8790
    }

DNS ও certificate ঠিক করুন। VPN অথবা trusted IP দিয়ে সীমিত করুন। প্রকাশ্য internet-এ চালানোর আগে proxy-তে login rate limiting এবং admin MFA/access gateway যোগ করে audit করুন। এই pilot-এ built-in MFA নেই। 
   
    sudo systemctl status linkview
    sudo journalctl -u linkview -f
    curl -f http://127.0.0.1:8790/health

## ব্যবহার
Admin tools থেকে দুটি HTTPS link save করুন। আবার খুললে Open লিংক পাবেন। পৃথক অ্যাপের নিজস্ব login/permission প্রযোজ্য। Client-কে শুধু master URL ও তার নিজস্ব username/password দিন। Add MikroTik দিয়ে শুরু করুন। Add device থেকে parent বাছুন। নেটওয়ার্কের সব IP যেন VPS থেকে আলাদাভাবে routable হয়। একাধিক সাইটে একই IP থাকলে আগে unique VPN/NAT management IP দিন। User access এ একাধিক root দিন। নাম পরিবর্তন করলে নতুন password দিন। User remove করলে তার access ও alerts বন্ধ হয়। Device details থেকে leaf আগে delete করুন। 

## Alerts
sudoedit /etc/linkview.env
তারপর sudo systemctl restart linkview
WhatsApp Business Cloud API এর WA_TOKEN, WA_ID (phone number ID), WA_VERSION, WA_TEMPLATE, WA_LANG দিন। অনুমোদিত template-এ দুটি positional body variable রাখুন, যেমন Device {{1}} is now {{2}}. সম্মতি দেওয়া client-এর Edit access-এ country code সহ শুধু digits লিখুন। খালি রাখলে channel বন্ধ। প্রথম reading-এ alert নেই। প্রতি cycle শেষে ১২০ সেকেন্ড বিরতি, পরপর দুইবার ping ব্যর্থ হলে offline, একবার সফল হলে online। ICMP block হলে offline দেখাতে পারে। এটি router API, automatic discovery বা traffic telemetry নয়। ব্যর্থ delivery journal-এ দেখুন। Durable retry নেই, config change চলাকালে alert বাদ পড়তে পারে।

## Git Safe Update
শুধু trusted reviewed main branch ব্যবহার করুন। GitHub-এ branch protection রাখুন। repo code সার্ভিসের data ও secrets পড়তে পারে। Admin tools এ install-এর হুবহু HTTPS repo URL, private repo-র জন্য স্বল্পমেয়াদি contents read token ও admin password দিন। ১০০ সেকেন্ডের বেশি proxy timeout রাখুন। টোকেন DB-তে রাখা হয় না। Update শুধুমাত্র master code, Python dependencies ও /opt/linkview/run.sh বদলায় না। একই schema ও compatible dependencies বজায় রাখুন।

/var/lib/linkview/network.db কোডের বাইরে থাকে। Update বা device delete এর আগে backup-*.db হয়। আলাদা encrypted offsite backup রাখুন ও restore পরীক্ষা করুন। disk space দেখুন। /health ব্যর্থ হলে supervisor আগের code চালানোর চেষ্টা করে। এতে data migration undo হয় না। নতুন version journal-এ Activated দেখে নিশ্চিত করুন। 

Restore on a stopped service only. Replace BACKUP with a verified filename.
    
    sudo systemctl stop linkview
    sudo cp -a /var/lib/linkview/network.db /var/lib/linkview/recovery.db
    sudo install -m600 -o linkview /var/lib/linkview/BACKUP.db /var/lib/linkview/network.db
    sudo systemctl start linkview

পুরোনো backup ফিরিয়ে আনলে পরের পরিবর্তন হারাবে। /etc/linkview.env গোপনে আলাদা backup রাখুন। INITIAL_PASSWORD শুধু প্রথম DB তৈরির সময় প্রযোজ্য। একটিই Gunicorn worker রাখুন। Test in a separate checkout with Flask installed via python test.py.

## v4 cache
ড্যাশবোর্ড খোলা থাকলে ৩০ সেকেন্ড পরপর সার্ভারে version চেক হয়। অপরিবর্তিত হলে ডিভাইস তালিকা ফেরত যায় না। ট্যাব hidden বা dialog খোলা থাকলে চেক বন্ধ। SQLite-এ inventory এবং সর্বশেষ নিয়মিত probe থাকে। API/Identity/প্রতি-ইউজার snapshot RAM-এ, restart হলে rebuild। উৎসের সঙ্গে স্থায়ী connection নেই। Check now নির্বাচিত ডিভাইসের TCP বা ping পরীক্ষা করে। ১৫ সেকেন্ডের মধ্যে আবার চাপলে একই ফল দেখায়। এই পরীক্ষায় WhatsApp যায় না ও dashboard baseline বদলায় না। কোনো পাসওয়ার্ড ডেমোতে লিখবেন না।
