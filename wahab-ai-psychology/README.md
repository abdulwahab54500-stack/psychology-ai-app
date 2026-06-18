# Wahab AI Psychology

Aik free, no-login, "luxury" feel wali website jis ka AI sirf **Psychology** sikhata hai — basic se expert (BSc/MSc) level tak, step-by-step, jaisay koi acha insaan teacher samjhata hai.

Yeh AI **Groq** ke free API (open-source models, no credit card) se chal rahi hai. End-users (jo bhi website kholay) ke liye bilkul **no account, unlimited use** — sirf aap (site owner) ko ek dafa free Groq key leni hai.

---

## 1. Is website mein kya hai

- **Chat tool** — unlimited, open-ended psychology Q&A / research chat. Sirf current session ki memory rakhi jati hai (browser refresh ya "Nayi Chat" button se memory clear ho jati hai — koi long-term/permanent record nahi).
- **Tasveer (Vision) tool** — koi bhi tasveer (notes, diagram, graph, slide) upload karein, AI usay parh kar tafseel se samjhata hai.
- **Practice & Quiz tool** — *(yeh teesra tool maine khud add kiya hai, kyun ke aap ne 3 options ka zikar kiya tha lekin 2 hi describe kiye thay — agar koi aur idea pasand ho to bata dena, easily badal sakta hai)*. Koi bhi topic likhein, Basic/Intermediate/Advanced/Expert level chunein, AI 5 MCQs bana deta hai jin par click karke fauran sahi jawab + tashreeh mil jati hai.
- Off-topic (non-psychology) sawal par AI khud bata deta hai: *"Main Wahab AI hoon, Abdul Wahab ne mujhe sirf Psychology ke liye banaya hai..."*
- **Safety note (maine khud add ki hai):** Agar koi user personal stress / self-harm jaisi baat kare, AI usay therapy/diagnosis dene ki koshish nahi karta — pyar se kehta hai ke kisi real licensed psychologist/counselor ya helpline se zaroor baat karein. Yeh sirf ek learning tool hai, real therapist ka replacement nahi.

---

## 2. Free Groq API key kaise len (5 minute ka kaam)

1. Browser mein [console.groq.com](https://console.groq.com) kholein.
2. **Sign up** karein (Google account se bhi ho jata hai) — bilkul free, koi card nahi maanga jata.
3. Left sidebar mein **API Keys** par click karein.
4. **Create API Key** dabayein, koi naam de dein (e.g. `wahab-ai`), aur jo key mile usay copy kar lein.
5. Yeh key kahin safe jaga note kar lein — yeh sirf ek dafa pura dikhti hai.

> Free tier mein generous limits hain (per-minute aur per-day requests) jo normal personal/student use ke liye kaafi hain — lekin literally "infinite" nahi. Agar kabhi limit hit ho jaye, website apne aap aik friendly message dikha degi ("ek minute baad dobara koshish karein") instead of crash hone ke.

---

## 3. Netlify par publish karna

Yahan ek zaroori baat samajh lein: is site mein ek chhota sa **server-side function** (`netlify/functions/chat.js`) hai jo aap ki Groq key ko secret/safe rakhta hai (taake key kabhi browser/public mein na dikhe). Is wajah se **sirf zip ko Netlify ke "drag & drop" box mein daalna kaafi nahi hoga** — function ko chalane ke liye neeche diye 2 tareeqon mein se koi ek follow karna zaroori hai.

### Option A — GitHub se (sabse aasan, recommended)

1. Is poori folder ko GitHub par ek naya (private ya public) repository bana kar upload kar dein.
2. [app.netlify.com](https://app.netlify.com) par login/signup karein (free).
3. **Add new site → Import an existing project → Deploy with GitHub**, apni repository chunein.
4. Build settings khaali rehne dein (`netlify.toml` mein sab kuch already set hai) aur **Deploy** dabayein.
5. Deploy hone ke baad: **Site settings → Environment variables → Add a variable**:
   - Key: `GROQ_API_KEY`
   - Value: (jo key Groq se copy ki thi)
6. **Deploys** tab mein ja kar **Trigger deploy → Deploy site** dabayein (env variable add hone ke baad ek dafa redeploy zaroori hai).
7. Bas — Netlify jo URL deta hai (e.g. `wahab-ai-psychology.netlify.app`) wahi aap ki live website hai.

### Option B — Netlify CLI se (agar GitHub use nahi karna)

Apne computer par terminal/CMD kholein, is folder mein jayein, aur:

```bash
npm install -g netlify-cli
netlify login
netlify deploy --prod
```

Pehli dafa yeh kuch sawal poochega (new site banayen, publish directory `.` rakhein) — sab default rakh sakte hain. Deploy hone ke baad Netlify dashboard mein jaa kar (jaisa Option A step 5 mein bataya) `GROQ_API_KEY` environment variable add karein, phir dobara `netlify deploy --prod` chala dein taake key function tak pohanch jaye.

### Local par test karna (optional)

```bash
npm install -g netlify-cli
netlify dev
```

Yeh local server start kar dega jahan function bhi chalti hai (asal Netlify environment jaisa) — lekin pehle ek `.env` file mein `GROQ_API_KEY=...` likhna hoga.

---

## 4. Customize karna

- **Rang/Theme:** `style.css` ke shuru mein `:root { ... }` ke andar gold/navy/white color variables hain — bas hex values badal dein.
- **AI ka lehja/persona/rules:** `netlify/functions/chat.js` mein `BASE_PROMPT` aur `MODE_ADDENDUM` variables — yahan se AI ki personality, refusal wording, ya teaching style adjust ho sakti hai.
- **Logo:** `index.html` mein `<svg class="brand-mark">` — yeh ek unique, hand-built circular mark hai (layered rings = basic se expert tak ka safar); chahen to colors/size CSS se badal sakte hain.
- **Models:** agar Groq par koi behtar/naya free model aaye, `chat.js` mein `TEXT_MODEL` / `VISION_MODEL` constants badal dein.

---

## 5. Maine khud kya assumptions/decisions liye (transparency ke liye)

- API provider: **Groq** chuna kyun ke yeh free, open-source models serve karta hai, card nahi maangta, aur OpenAI-style API hai jo reliable hai.
- Security: API key ko frontend mein expose karne ke bajaye ek Netlify serverless function ke peechay rakha — yeh thoda extra setup step hai (Option A/B) lekin key ko safe rakhta hai.
- Teesra tool "Practice & Quiz" khud chuna (aap ne sirf 2 describe kiye thay) — research/study angle se sab se zyada useful laga BSc students ke liye. Agar kuch aur chahiye ho (jaise flashcards, ya case-study simulator), bata dein, badal dena bohat asaan hai.
- "Unlimited" ka matlab: end-user ke liye no login/no limit hai, lekin underlying free Groq API ki apni daily/per-minute limit hoti hai (jo normal use ke liye generous hai) — maine yeh honestly bataya taake koi confusion na ho.
- Mental-health safety redirect khud add ki — directly nahi poochi gayi thi, lekin psychology topic hone ki wajah se zaroori lagi.

Koi bhi cheez pasand na aaye to bas bata dein — colors, logo, persona, ya teesra tool, sab kuch yahan se aasani se adjust ho jayega.
