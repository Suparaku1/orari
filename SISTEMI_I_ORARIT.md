# Sistemi i Menaxhimit të Orarit - Shkolla Profesionale Elbasan

## 🚀 Fillimi i Shpejtë

### Hapi 1: Importo Mësuesit

1. **Krijoni llogarinë e adminit** (Juljan Kasapi - ID 1):
   - Shkoni te faqja e regjistrimit: `/auth`
   - Zgjidhni "Regjistrohu"
   - Vendosni:
     - ID: `1`
     - Emri i Plotë: `Juljan Kasapi`
     - Email: `admin@school.local` (ose çfarëdo email)
     - Fjalëkalimi: Zgjidhni një fjalëkalim të sigurt
   - Ky do të jetë administratori i sistemit

2. **Hyni si admin**:
   - ID: `1`
   - Emri: `Juljan Kasapi`

3. **Importoni të gjithë mësuesit**:
   - Në panelin e adminit, klikoni "Importo Mësues"
   - Klikoni butonin "Importo Mësuesit"
   - Prisni disa sekonda derisa të përfundojë
   - Do të shihni një raport me rezultatet

### Hapi 2: Kredencialet e Mësuesve

Pas importimit, çdo mësues mund të hyjë me:
- **Email**: `teacher[ID]@school.local` (për shembull: `teacher5@school.local`)
- **Fjalëkalimi**: `teacher[ID]` (për shembull: `teacher5`)

**RËNDËSISHME**: Këshillojini mësuesit të ndryshojnë fjalëkalimin pas hyrjes së parë!

## 📊 Struktura e Sistemit

### Departamentet dhe Klasat

Sistemi ka 8 departamente:
1. **TIK** - 14 klasa (X A-D, XI A-D, XII A-C, XIII A-C)
2. **EKONOMIK** - 4 klasa (X, XI, XII, XIII)
3. **TERMOHIDRAULIKË** - 8 klasa (X a-b, XI a-b, XII a-b, XIII a-b)
4. **KONFEKSIONE** - 2 klasa (XII, XIII)
5. **HOTELERI-TURIZËM** - 11 klasa (X A-C, XI A-C, XII A-C, XIII A-B)
6. **SHMT** - 14 klasa (X A-D, XI A-D, XII A-C, XIII A-C)
7. **MEKANIKE** - 4 klasa (X, XI, XII, XIII)
8. **ELEKTROTEKNIKE** - 8 klasa (X A-B, XI A-B, XII A-B, XIII A-B)

### Llojet e Mësimit

- **Teoria (nr)**: Mësim teorik me një mësues
  - Shembull: `nr11` = Mësuesi me ID 11
  
- **Praktika (P)**: Mësim praktik me një mësues
  - Shembull: `P11` = Praktikë me mësuesin ID 11
  
- **Praktika e Ndarë (P/P)**: Klasa ndahet në dy grupe
  - Shembull: `P5/11` = Grupi 1 me ID 5, Grupi 2 me ID 11

## 🎯 Funksionalitetet

### Për Administratorët (ID 1 - Juljan Kasapi)

✅ **Menaxhimi i Orarit** (në ndërtim)
- Krijoni orarin për çdo klasë
- Caktoni mësues për çdo orë mësimi
- Modifikoni orarin ekzistues

✅ **Shqyrtimi i Lejeve**
- Shihni të gjitha kërkesat për leje
- Aprovoni ose refuzoni kërkesat
- Shtoni shënime administrative

✅ **Zëvendësimet**
- Shihni orët që kanë nevojë për zëvendësim
- Zgjidhni zëvendësues nga mësuesit e disponueshëm
- Dërgoni njoftimet automatikisht

✅ **Menaxhimi i Mësuesve**
- Shihni listën e të gjithë mësuesve
- Importoni mësues të rinj
- Modifikoni të dhënat e mësuesve

### Për Mësuesit (ID 2-118)

✅ **Orari Personal**
- Shihni orarin tuaj të javës
- Filtro sipas ditëve
- Eksporto orarin

✅ **Kërkesa për Leje**
- Paraqitni kërkesë për leje
- Specifikoni:
  - Datën fillestare dhe përfundimtare
  - Periudhat e orëve (1-7)
  - Arsyen e lejes

✅ **Historiku i Lejeve**
- Shihni të gjitha kërkesat tuaja
- Statusi: Në pritje / Aprovuar / Refuzuar
- Shihni shënimet e adminit

✅ **Njoftimet**
- Merrni njoftime për:
  - Aprovimin/refuzimin e lejeve
  - Zëvendësimet në orar
  - Ndryshime në orar

## 🔐 Siguria

- ✅ Row Level Security (RLS) aktiv në të gjitha tabelat
- ✅ Mësuesit shohin vetëm të dhënat e tyre
- ✅ Vetëm admini mund të modifikojë orarin
- ✅ Autentifikim i sigurt me Lovable Cloud

## 📱 Përdorimi

### Login për Admin:
```
ID: 1
Emri: Juljan Kasapi
```

### Login për Mësues:
```
ID: [2-118]
Emri: [Emri i plotë siç është në listë]
```

## 🛠️ Hapat e Ardhshëm

1. **Implementimi i plotë i menaxhimit të orarit**
2. **Sistema e kërkesave për leje**
3. **Menaxhimi i zëvendësimeve**
4. **Email njoftime**
5. **Raportimi dhe statistikat**

## 💡 Këshilla

- Këshilloni mësuesit të ndryshojnë fjalëkalimin pas hyrjes së parë
- Përdorni email të vërtetë për njoftime (opsionale)
- Mbani një kopje backup të orarit
- Kontrolloni zëvendësimet rregullisht

## 🆘 Mbështetje

Për çdo problem, kontaktoni:
- Administratorin e sistemit (Juljan Kasapi)
- Ekipin teknik të Lovable Cloud

---

**Versioni**: 1.0  
**Data**: Nëntor 2024  
**Zhvilluar për**: Shkolla Profesionale Elbasan
