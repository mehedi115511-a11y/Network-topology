# LinkView 5 | ডোমেইন ছাড়া শুরু

শুধু নতুন Ubuntu Server 24.04 x86_64 VPS। আগের stack.sh বা install.sh আলাদাভাবে চালাবেন না। প্যাকেজের README-তে পুরোনো domain mode-এর নির্দেশনা আছে, IP mode-এ এই ফাইল অনুসরণ করুন।

1. স্থায়ী public IPv4 ব্যবহার করুন। ক্লাউড firewall-এ SSH নিজের IP, TCP 80 internet (Let's Encrypt validation ও renewal), TCP 8443, 9443, 10443 প্রথমে কেবল নিজের admin IP। অন্য inbound default deny, বিশেষ করে 18080 ও 18443। Docker host-এর প্রকাশিত পোর্ট cloud firewall দিয়ে সীমিত রাখুন। UISP setup ও Zabbix password পরিবর্তনের পর 9443 অনুমোদিত UISP device IP/VPN এবং 8443 অনুমোদিত client IP/VPN-কে দিন। একই host-এর cookies port অনুযায়ী আলাদা হয় না। তিন app আলাদা browser profile-এ ব্যবহার করুন। client-দের আলাদা domain চালুর আগে উন্মুক্ত internet-এ দেবেন না।
2. ZIP সরাসরি VPS-এর নিজের home-এ SFTP দিয়ে নিন। উদাহরণ Windows PowerShell থেকে PUBLIC_IP ও USER বদলে চালান।

    scp .\LinkView-v5.zip USER@PUBLIC_IP:~/

3. VPS কনসোলে PUBLIC_IP বদলে চালান।

    sudo apt-get update && sudo apt-get install -y unzip
    unzip LinkView-v5.zip -d linkview5
    cd linkview5
    sudo bash stack-ip.sh PUBLIC_IP

4. master admin-এর generated password নিরাপদে রাখুন। লগের ছবি দিলে sensitive অংশ ঢেকে দিন। কয়েক মিনিট পরে চালান।

    sudo bash verify-ip.sh
    sudo /opt/lv-cert/bin/certbot renew --cert-name linkview-ip --dry-run

5. HTTPS-এ PUBLIC_IP:8443 master, PUBLIC_IP:9443 UISP, PUBLIC_IP:10443 Zabbix। UISP প্রথম setup-এ public connector address ও device key-তে 9443 যাচাই করুন। জেনারেট হওয়া key অন্যকে দেবেন না। Zabbix default credentials বদলান। API token বসানোর জন্য README দেখুন। VPS থেকে নিজের public IP পৌঁছাতে না পারলে network provider-এর NAT loopback যাচাই করুন। Port 80 বন্ধ করলে short-lived certificate renewal ব্যর্থ হবে।
6. নতুন IP mode এখনো বাস্তব VPS-এ যাচাই হয়নি। কোনো ধাপ ব্যর্থ হলে installer আবার চালানোর আগে log দেখুন। কোনো DB বা volume মুছবেন না। ZIP install-এ Git update বন্ধ। পরে /etc/linkview.env-এ REPO=https://github.com/OWNER/REPO.git বসিয়ে sudo systemctl restart linkview দিন। কোনো token URL-এ নয়।
7. পরে domain যুক্ত করতে fresh installer আবার চালাবেন না। existing nginx listeners এবং DB রেখে DNS, TLS, UISP advertised address ও master API URLs পরিকল্পিতভাবে পরিবর্তন করতে হবে।
