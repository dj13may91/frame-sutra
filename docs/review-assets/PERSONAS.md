# Frame Sutra — Reusable 22-Persona Review Panel

Saved permanently at [`docs/review-assets/personas.json`](./personas.json) so any future UI, feature, or content update can be reviewed consistently by the exact same panel.

## Panel Composition (22 Personas — 2 of Each Type)

| Category | Sub-Type | Count | Personas |
|---|---|---:|---|
| **Class 9 Students** | Intelligent Boys | 2 | **Aarav Mehta** (Pune, topper/fast reviser), **Kabir Sharma** (Bengaluru, self-learner/dark-mode user) |
| **Class 9 Students** | Little Struggling Boys | 2 | **Rohan Verma** (Lucknow, 4G budget phone, text-overwhelmed), **Devansh Patel** (Jaipur, late-night shared phone, Hinglish-first) |
| **Class 9 Students** | Intelligent Girls | 2 | **Ananya Iyer** (Chennai, iPad/laptop, checklist & PDF lover), **Meera Nair** (Delhi NCR, quick exercise-timestamp jumper) |
| **Class 9 Students** | Little Struggling Girls | 2 | **Priya Yadav** (Patna, shy learner, intimidated by clutter/paywalls), **Sanya Gupta** (Indore, YouTube-first exam reviser) |
| **Teachers** | CBSE School Teachers | 2 | **Sunita Deshmukh** (Pune, 20y NCERT veteran), **Rajesh Kulkarni** (Hyderabad, smartboard timestamp jumper) |
| **Teachers** | Coaching / Online Educators | 2 | **Vikramaditya Singh** (Kanpur, local tuition + printable PDFs), **Neha Kapoor** (Gurgaon, online pedagogy & completion) |
| **Parents** | Tech-Savvy / Urban Parents | 2 | **Deepak Joshi** (Noida, IT manager, trust & progress), **Kavita Menon** (Kochi, architect, eye-comfort & calm UI) |
| **Parents** | Busy / Non-Tech / Budget Parents | 2 | **Ramesh Agarwal** (Surat, WhatsApp-first, wants instant clarity), **Shobha Devi** (Bhopal, low-tech mother helping daughter) |
| **Media Executives** | Content Retention & Publishing | 2 | **Siddharth Rao** (Mumbai, VP Retention / Time-to-First-Play), **Aditi Chatterjee** (Kolkata, Head of Digital Publishing & YouTube parity) |
| **UI/UX Architects** | IA / Flow & Design Systems | 2 | **Rohan Malhotra** (Bengaluru, Principal Product Designer, click-depth), **Tanvi Kulkarni** (Pune, Staff Design Systems & Accessibility) |
| **Social Media Heads** | Growth Funnels & Community | 2 | **Karan Kapoor** (Delhi, YouTube-to-web funnel), **Ishita Banerjee** (Mumbai, Gen-Z appeal & bookmarkability) |

## How to Reuse This Panel

Run the free-tier multi-iteration review engine anytime with:
```bash
python3 scripts/run_persona_review.py --plan docs/UI_REDESIGN_PLAN.md --screenshots docs/review-assets/screenshots/manifest.json
```
