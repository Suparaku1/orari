# 📚 Manuali i Përdoruesit
## Sistemi i Menaxhimit të Orarit - Shkolla Profesionale Elbasan

---

## 📋 Përmbajtja

1. [Hyrje](#hyrje)
2. [Për Mësuesit](#për-mësuesit)
3. [Për Administratorët](#për-administratorët)
4. [Udhëzues Hap-pas-Hapi](#udhëzues-hap-pas-hapi)
5. [FAQ](#faq)

---

## 🎯 Hyrje

Ky sistem është krijuar për menaxhimin e plotë të orarit shkollor, lejeve të mësuesve, dhe zëvendësimeve. Sistemi përmban dy role kryesore:

- **Mësues (Teacher)**: Mund të shikojë orarin personal, të kërkojë leje, dhe të menaxhojë disponueshmërinë
- **Administrator (Admin)**: Ka akses të plotë për menaxhimin e orarit, aprovimin e lejeve, dhe caktimin e zëvendësuesve

### Kredencialet e Para

- **ID e Mësuesit**: 1-118 (Administrator: ID 1 - Juljan Kasapi)
- **Fjalëkalimi**: Vendoset gjatë regjistrimit

---

## 👨‍🏫 Për Mësuesit

### 🏠 Dashboard-i Kryesor

Pas hyrjes në sistem, do të shfaqet dashboard-i me opsionet:

| Kartë | Përshkrimi |
|-------|------------|
| 📅 **Orari Im** | Shikoni orarin tuaj të plotë javor |
| 📝 **Kërko Leje** | Paraqitni kërkesë për leje |
| 🕐 **Lejet e Mia** | Shikoni statusin e kërkesave |
| 📊 **Bilanci i Lejeve** | Shikoni kuotat e mbetura |
| 📆 **Kalendari Im** | Pamje vizuale e ngjarjeve |
| 💬 **Mesazhet** | Komunikoni me kolegë dhe admin |
| 📁 **Dokumentet** | Shikoni/ndani dokumente |
| 🧪 **Laboratorët** | Rezervoni laboratorë |
| 👤 **Profili Im** | Editoni të dhënat personale |
| 📆 **Disponueshmëria** | Vendosni disponueshmërinë |

### 📅 Shikimi i Orarit

1. Klikoni **"Orari Im"** në dashboard
2. Zgjidhni klasën nga lista
3. Orari shfaqet në formë tabele me:
   - Ditët (E Hënë - E Premte)
   - Orët (1-8)
   - Llojet: Teorike (blu), Praktike (gjelbër), Praktike e Ndarë (portokalli)

### 📝 Kërkesa për Leje

1. Klikoni **"Kërko Leje"**
2. Zgjidhni llojin:
   - 1 Ditë të Plotë
   - Shumë Ditë
   - 1 Orë Specifike
   - Disa Orë
3. Zgjidhni datën/datat
4. Shkruani arsyen
5. Klikoni **"Dërgo Kërkesën"**

> ⚠️ Kërkesa do të shqyrtohet nga administratori dhe do të merrni njoftim kur të aprovohet/refuzohet.

### 📊 Bilanci i Lejeve

Shikoni kuotat tuaja për:
- **Leje Sëmundjeje**: Ditët e disponueshme për sëmundje
- **Pushime Verore**: Pushimet vjetore
- **Leje Personale**: Për nevoja personale
- **Leje Lindjeje**: Nëse aplikohet

Ngjyrat tregojnë statusin:
- 🟢 **Jeshile**: Kuotë e mjaftueshme
- 🟡 **Verdhë**: Kuotë e ulët (≤3 ditë)
- 🔴 **Kuqe**: Kuotë e shteruar

---

## 👨‍💼 Për Administratorët

### 🎛️ Paneli Administrativ

Si administrator, keni akses në funksione të avancuara:

| Funksioni | Përshkrimi |
|-----------|------------|
| ⚡ **Veprime të Shpejta** | Butona për aksione të shpejta |
| 📊 **Grafikët e Dashboard** | Statistika vizuale për leje dhe zëvendësime |
| 🤖 **Sugjerime Automatike** | AI sugjeron zëvendësuesit më të mirë |
| 📅 **Menaxho Orarin** | Krijo/edito orarin e klasave |
| ✅ **Kërkesat për Leje** | Aprovo/refuzo kërkesat |
| 🔔 **Zëvendësimet** | Cakto mësues zëvendësues |
| 👥 **Mësuesit** | Lista e mësuesve |
| 📊 **Analitika** | Statistika dhe trendet |
| 📈 **Raporte Mujore** | Statistika të detajuara me grafikë |
| 💬 **Mesazhet** | Komunikim me mësuesit |
| 📁 **Dokumentet** | Menaxho dokumente |
| 🧪 **Laboratorët** | Aprovo rezervimet |
| 📤 **Importo Mësues** | Ngarko nga Excel |
| 📝 **Regjistri Auditimit** | Historia e ndryshimeve |
| 🏢 **Dashboard Departamentesh** | Statistika për drejtim |
| 💰 **Bilanci i Lejeve** | Menaxho kuotat |
| ⏱️ **Analitika Orarit** | Konflikte dhe orë mësuesish |
| 📆 **Kalendari i Integruar** | Pamje e plotë |
| 📱 **Instalo Aplikacionin** | PWA për mobile |

### 📊 Grafikët e Dashboard-it

Dashboard-i administrativ përmban:

1. **Statistika Përmbledhëse**:
   - Numri total i mësuesve
   - Leje në pritje për aprovim
   - Leje të aprovuara këtë muaj
   - Zëvendësime aktive sot

2. **Trendet Mujore**:
   - Grafik linear i lejeve dhe zëvendësimeve gjatë 6 muajve

3. **Statusi i Lejeve**:
   - Grafik me kolona për leje të aprovuara vs refuzuara

4. **Llojet e Lejeve**:
   - Grafik pie për shpërndarjen e lejeve sipas llojit

### 🤖 Sugjerime Automatike Zëvendësimi

Sistemi përdor një algoritëm inteligjent për të sugjeruar zëvendësuesit më të mirë:

**Kriteret e vlerësimit:**
- ✅ I lirë në orën e kërkuar (+40 pikë)
- 📅 Ka shënuar disponueshmëri (+20 pikë)
- 📉 Pak zëvendësime të mëparshme (+15 pikë)
- ⏰ Ngarkesë e ulët javore (+10 pikë)

**Si ta përdorni:**
1. Shkoni te **Zëvendësimet** ose shikoni në dashboard
2. Për çdo zëvendësim, shikoni 5 kandidatët më të mirë
3. Klikoni **"Cakto Automatikisht"** për zgjedhjen e sugjeruar
4. Ose zgjidhni manualisht nga lista

### 📅 Menaxhimi i Orarit

#### Mënyra 1: Tabela (Grid)
1. Shkoni te **"Menaxho Orarin"**
2. Zgjidhni drejtimet dhe klasën
3. Klikoni në qelizën e dëshiruar
4. Zgjidhni mësuesin dhe llojin e orës
5. Ruani ndryshimet

#### Mënyra 2: Manual
1. Shkoni te tab-i **"Manual"**
2. Zgjidhni: Klasën → Ditën → Orën
3. Zgjidhni llojin (Teorike/Praktike/Praktike e Ndarë)
4. Vendosni ID e mësuesit (1-118)
5. Sistemi kontrollon konfliktet automatikisht!

#### Mënyra 3: Import Excel
1. Shkoni te tab-i **"Import"**
2. Ngarkoni skedarin Excel me formatin:
   - Kolona: Klasa, Dita, Ora, Tipi, Mësues ID, Mësues ID 2

### ✅ Aprovimi i Lejeve

1. Shkoni te **"Kërkesat për Leje"**
2. Shikoni kërkesat në pritje
3. Për secilën kërkesë shihni:
   - Emri i mësuesit
   - Datat e kërkuara
   - Arsyeja
   - Orë zëvendësimi të nevojshme
4. Klikoni **"Aprovo"** ose **"Refuzo"**
5. Shtoni shënim (opsionale)

> ✅ Kur aprovoni, zëvendësimet krijohen automatikisht!

### 🔔 Menaxhimi i Zëvendësimeve

1. Shkoni te **"Zëvendësimet"**
2. Shikoni zëvendësimet e pa-caktuara
3. Për secilën, zgjidhni mësuesin zëvendësues
4. Sistemi sugjeron mësuesit e disponueshëm
5. Konfirmoni caktimin

### 💰 Menaxhimi i Bilancit të Lejeve

1. Shkoni te **"Bilanci i Lejeve"**
2. Zgjidhni vitin akademik
3. Klikoni **"Inicializo Kuotat"** për mësues të rinj
4. Vendosni kuotat standarde:
   - Sëmundje: 15 ditë
   - Pushime: 30 ditë
   - Personale: 5 ditë
5. Editoni kuotat individuale nëse nevojitet

### ⏱️ Analitika e Orarit

1. Shkoni te **"Analitika Orarit"**
2. Shikoni:
   - **Konflikte**: Mësues me orë të njëjtë në klasa të ndryshme
   - **Raporti i Orëve**: Orë javore për çdo mësues
   - **Import i Avancuar**: Importo orare dhe mësues nga Excel

---

## 📖 Udhëzues Hap-pas-Hapi

### Regjistrimi i një Mësuesi të Ri

```
1. Shkoni në faqen /auth
2. Klikoni tab-in "Regjistrohu"
3. Plotësoni:
   - ID e Mësuesit (1-118)
   - Emri i Plotë
   - Email (opsionale)
   - Fjalëkalimi
4. Klikoni "Regjistrohu"
5. Hyni me kredencialet e reja
```

### Krijimi i një Orari të Ri (Admin)

```
1. Hyni si administrator
2. Shkoni: Menaxho Orarin → Manual
3. Zgjidhni klasën (p.sh. "X A TIK")
4. Filloni me E Hënë, Ora 1
5. Zgjidhni llojin e orës
6. Vendosni ID e mësuesit
7. Klikoni "Regjistro Orën"
8. Sistemi kalon automatikisht në orën tjetër
9. Vazhdoni deri në plotësim
```

### Kërkesa dhe Aprovimi i Lejes

```
Mësuesi:
1. Dashboard → Kërko Leje
2. Zgjidhni "1 Ditë të Plotë"
3. Zgjidhni datën
4. Shkruani arsyen: "Vizitë mjekësore"
5. Dërgoni kërkesën

Administratori:
1. Panel Admin → Kërkesat për Leje
2. Gjeni kërkesën e re
3. Klikoni "Aprovo"
4. Shtoni shënim: "Aprovuar"
5. Zëvendësimet krijohen automatikisht
```

### Instalimi si Aplikacion Mobile (PWA)

```
Android:
1. Hapni faqen në Chrome
2. Klikoni menunë (⋮)
3. Zgjidhni "Shto në ekranin bazë"
4. Konfirmoni instalimin

iPhone:
1. Hapni faqen në Safari
2. Klikoni ikonën e ndarjes
3. Zgjidhni "Shto në ekranin bazë"
4. Konfirmoni instalimin
```

---

## ❓ FAQ

### Si të ndryshoj fjalëkalimin?
Shkoni te **Profili Im** dhe ndryshoni fjalëkalimin në seksionin e sigurisë.

### Pse nuk mund të shoh orarin?
Sigurohuni që:
- Jeni të kyçur në sistem
- Keni zgjedhur klasën e duhur
- Ka të dhëna orari të regjistruara

### Si ta di nëse leja ime u aprovua?
Do të merrni njoftim në sistem (ikona e ziles) dhe nëse keni aktivizuar njoftimet push, do të merrni njoftim edhe në pajisje.

### Çfarë ndodh kur aprovohet leja?
1. Statusi ndryshohet në "Aprovuar"
2. Krijohen automatikisht zëvendësime për orët tuaja
3. Administratori mund të caktojë zëvendësues
4. Bilanci juaj përditësohet

### Si të raportoj një problem?
Kontaktoni administratorin nëpërmjet seksionit **Mesazhet** ose drejtpërdrejt.

---

## 📞 Kontakt & Mbështetje

- **Administrator Sistemi**: Juljan Kasapi (ID: 1)
- **Email**: juljan.kasapi@gmail.com
- **Shkolla**: Shkolla Profesionale Elbasan

---

*Krijuar me ❤️ nga Esmerald Suparaku*
*© 2026 Shkolla Profesionale Elbasan*
