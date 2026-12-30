from __future__ import annotations

import json
import os
import re
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional, Tuple

import httpx

from models import BlueprintModule, BlueprintPhase, IntentOption, ProjectBlueprint, RequirementItem, utc_now_iso

SAMPLE_BRIEFS: List[Dict] = [
    {
        "id": "ecommerce-mvp",
        "title": "E-Commerce Storefront MVP",
        "client_name": "Arjun Mehta · RetailCo",
        "raw_text": (
            "I want an e-commerce website. Users should be able to buy products.\n"
            "Make it fast, secure & simple.\n"
            "Customers should browse items by category and see clear product photos.\n"
            "We need a checkout flow that feels modern and works well on phones."
        ),
    },
    {
        "id": "telehealth-app",
        "title": "Telehealth Clinic Portal",
        "client_name": "Dr. Priya Nair · CareBridge",
        "raw_text": (
            "We need a web app where patients can book video consultations with doctors.\n"
            "Make the interface clean, reliable, and user-friendly for seniors.\n"
            "Doctors should view appointment schedules and write digital prescriptions.\n"
            "Everything must be scalable because we plan to expand across cities."
        ),
    },
    {
        "id": "saas-dashboard",
        "title": "B2B SaaS Analytics Hub",
        "client_name": "Marcus Cole · MetricFlow",
        "raw_text": (
            "Build a dashboard where team leads track weekly sales KPIs in real time.\n"
            "Managers should export reports and invite team members by email.\n"
            "Make it super fast and visually modern like Linear.\n"
            "It should be easy to maintain and flexible for future integrations."
        ),
    },
]

VAGUE_TERM_LIBRARY: Dict[str, Dict] = {
    "fast": {
        "label": "Performance Target",
        "options": [
            IntentOption(
                id="opt-fast-a",
                label="Option A: LCP < 2s + Edge Caching (Recommended)",
                description="Sub-2s Largest Contentful Paint, Redis API caching, and Core Web Vitals budget.",
                spec_text="Achieve LCP < 2.0s on 4G mobile, TTFB < 300ms, with image optimization and HTTP/2 CDN caching.",
                recommended=True,
            ),
            IntentOption(
                id="opt-fast-b",
                label="Option B: Static CDN Caching",
                description="Pre-rendered static pages served via global CDN with lazy-loaded dynamic widgets.",
                spec_text="Serve catalog and marketing routes via static CDN; hydrate dynamic cart/account state asynchronously.",
            ),
            IntentOption(
                id="opt-fast-c",
                label="Option C: MVP Baseline Performance",
                description="Standard SSR/SPA optimization without dedicated SLA or load-testing suite.",
                spec_text="Ship compressed assets, code splitting, and pagination targeting < 3.5s initial load.",
            ),
        ],
    },
    "secure": {
        "label": "Security Standard",
        "options": [
            IntentOption(
                id="opt-sec-a",
                label="Option A: SSL + OAuth 2.0 + RBAC (Recommended)",
                description="TLS 1.3 everywhere, OAuth 2.0 / JWT auth, OWASP Top 10 protections, and role checks.",
                spec_text="Enforce HTTPS/TLS 1.3, OAuth 2.0 + salted bcrypt hashing, CSRF/XSS hardening, and server-side RBAC.",
                recommended=True,
            ),
            IntentOption(
                id="opt-sec-b",
                label="Option B: Enterprise Compliance Pack",
                description="SOC 2 / PCI-DSS audit logging, MFA enforcement, WAF, and automated dependency scanning.",
                spec_text="Enable mandatory MFA, immutable security audit trails, WAF rules, and PCI-scoped payment tokens.",
            ),
            IntentOption(
                id="opt-sec-c",
                label="Option C: Basic Session Security",
                description="Standard email/password login with HTTPS and input validation for internal MVP.",
                spec_text="Use HTTPS, parameterized DB queries, rate limiting on auth endpoints, and secure HttpOnly cookies.",
            ),
        ],
    },
    "simple": {
        "label": "UX Complexity",
        "options": [
            IntentOption(
                id="opt-sim-a",
                label="Option A: 3-Click Guided Flow (Recommended)",
                description="Minimal navigation, progressive disclosure, and streamlined mobile-first checkout/actions.",
                spec_text="Limit primary user journey to ≤ 3 steps with clear progress indicators and contextual empty states.",
                recommended=True,
            ),
            IntentOption(
                id="opt-sim-b",
                label="Option B: Single-Page Minimal UI",
                description="Compact focused interface removing secondary settings and advanced filtering for v1.",
                spec_text="Deliver one primary workspace view with essential controls only; defer advanced tools to Phase 2.",
            ),
        ],
    },
    "modern": {
        "label": "Visual Design Direction",
        "options": [
            IntentOption(
                id="opt-mod-a",
                label="Option A: Design System + Dark/Light Mode (Recommended)",
                description="Clean typography, crisp component tokens, micro-interactions, and WCAG AA contrast.",
                spec_text="Build with tokenized Tailwind design system, responsive grid, subtle motion, and WCAG 2.1 AA contrast.",
                recommended=True,
            ),
            IntentOption(
                id="opt-mod-b",
                label="Option B: Utility-First Clean SaaS",
                description="High-density Linear-style layout focused on speed, clarity, and keyboard navigation.",
                spec_text="Adopt neutral surfaces, compact tables, crisp hairline borders, and keyboard-first shortcuts.",
            ),
        ],
    },
    "scalable": {
        "label": "Scalability Target",
        "options": [
            IntentOption(
                id="opt-sca-a",
                label="Option A: Horizontal Auto-Scaling (Recommended)",
                description="Stateless API containers, indexed DB, and async task queues for 10k+ concurrent users.",
                spec_text="Containerized stateless backend with Redis queue, read-ready DB indexes, and auto-scaling rules.",
                recommended=True,
            ),
            IntentOption(
                id="opt-sca-b",
                label="Option B: Modular Monolith (MVP Ready)",
                description="Clean service boundaries in a single deployable repo supporting up to ~1,000 daily users.",
                spec_text="Ship modular monolith with clean domain interfaces so high-load modules can split later.",
            ),
        ],
    },
    "clean": {
        "label": "Interface Clarity",
        "options": [
            IntentOption(
                id="opt-cln-a",
                label="Option A: Whitespace-Rich Accessible UI (Recommended)",
                description="Generous spacing, 16px+ readable body text, and strong visual hierarchy.",
                spec_text="Follow 8px spacing scale, high-contrast labels, and accessible touch targets (≥ 44px).",
                recommended=True,
            ),
            IntentOption(
                id="opt-cln-b",
                label="Option B: Compact Operational View",
                description="Condensed card and table layouts for power users viewing high information density.",
                spec_text="Provide compact tables and collapsible panels to keep key metrics visible above the fold.",
            ),
        ],
    },
    "user-friendly": {
        "label": "Usability & Accessibility",
        "options": [
            IntentOption(
                id="opt-ux-a",
                label="Option A: WCAG AA + Guided Onboarding (Recommended)",
                description="Large readable type, inline validation, keyboard navigation, and zero-jargon labels.",
                spec_text="Meet WCAG 2.1 AA contrast, add plain-English helper hints, and include first-run walkthrough.",
                recommended=True,
            ),
            IntentOption(
                id="opt-ux-b",
                label="Option B: Mobile-First Assistive Layout",
                description="Oversized primary buttons, clear steppers, and simplified forms for non-technical users.",
                spec_text="Use 18px minimum body text for senior readability, single-column forms, and clear confirmation modals.",
            ),
        ],
    },
    "reliable": {
        "label": "Reliability SLA",
        "options": [
            IntentOption(
                id="opt-rel-a",
                label="Option A: 99.9% Uptime + Automated Backups (Recommended)",
                description="Health checks, daily DB snapshots, error monitoring, and graceful retry logic.",
                spec_text="Target 99.9% uptime with automated daily backups, Sentry alerting, and graceful offline fallbacks.",
                recommended=True,
            ),
            IntentOption(
                id="opt-rel-b",
                label="Option B: Multi-AZ High Availability",
                description="Redundant regions, zero-downtime blue/green deploys, and real-time failover.",
                spec_text="Deploy multi-AZ replicas with blue/green releases and automated failover runbooks.",
            ),
        ],
    },
    "flexible": {
        "label": "Extensibility Scope",
        "options": [
            IntentOption(
                id="opt-flx-a",
                label="Option A: Webhook + REST API Architecture (Recommended)",
                description="Documented OpenAPI endpoints and webhook hooks ready for third-party integrations.",
                spec_text="Expose versioned REST API with OpenAPI schema and outbound webhooks for future integrations.",
                recommended=True,
            ),
            IntentOption(
                id="opt-flx-b",
                label="Option B: Configurable Rules Engine",
                description="Admin-editable settings, custom fields, and plugin adapters.",
                spec_text="Include JSON-schema custom fields and modular adapter interfaces for external tools.",
            ),
        ],
    },
    "easy to maintain": {
        "label": "Maintainability Standard",
        "options": [
            IntentOption(
                id="opt-mnt-a",
                label="Option A: Typed Codebase + CI Tests (Recommended)",
                description="Strict linting, unit/API tests, README docs, and GitHub Actions checks.",
                spec_text="Enforce Pydantic/TypeScript types, ≥ 75% core test coverage, CI checks, and setup docs.",
                recommended=True,
            ),
            IntentOption(
                id="opt-mnt-b",
                label="Option B: Low-Code Config Friendly",
                description="Centralized env configs and managed cloud services to minimize DevOps overhead.",
                spec_text="Use managed PaaS services, `.env.example`, and documented deployment scripts.",
            ),
        ],
    },
}

OMITTED_AREA_RULES: List[Dict] = [
    {
        "area": "Payments",
        "keywords": ["payment", "stripe", "razorpay", "paypal", "billing", "invoice", "subscription", "refund"],
        "applies_if": ["e-commerce", "ecommerce", "buy", "checkout", "store", "shop", "book", "consultation", "saas", "plan"],
        "category": "Payments",
        "description": "Payment gateway, currency, tax handling, refunds, and webhook failure recovery are not stated.",
        "questions": [
            "Which payment gateways must be supported (e.g., Stripe, Razorpay, PayPal, UPI)?",
            "Do we need refunds, partial captures, promo codes, or GST/VAT tax calculation?",
        ],
    },
    {
        "area": "Delivery",
        "keywords": ["delivery", "shipping", "courier", "tracking", "fulfillment", "dispatch", "pickup"],
        "applies_if": ["e-commerce", "ecommerce", "buy", "product", "store", "shop", "order"],
        "category": "Fulfillment",
        "description": "Shipping zones, courier APIs, delivery rates, and order tracking notifications are missing.",
        "questions": [
            "What delivery carriers or shipping methods are required (flat rate, live courier API, local pickup)?",
            "Should customers receive live tracking links via email, SMS, or WhatsApp?",
        ],
    },
    {
        "area": "Admin Panel",
        "keywords": ["admin", "backoffice", "cms", "inventory", "moderation", "role", "permission", "rbac"],
        "applies_if": ["e-commerce", "buy", "product", "doctor", "patient", "team", "saas", "dashboard", "website", "app"],
        "category": "Operations",
        "description": "Back-office controls for inventory, user roles, approvals, and content management are omitted.",
        "questions": [
            "Who manages inventory, users, or content, and what admin permissions/roles are required?",
            "Do admins need bulk CSV import/export or approval workflows?",
        ],
    },
    {
        "area": "Deadline",
        "keywords": ["deadline", "launch", "by ", "weeks", "months", "quarter", "timeline", "go-live", "due date"],
        "applies_if": [""],
        "category": "Governance",
        "description": "No target delivery date, MVP milestone schedule, or budget constraint is mentioned.",
        "questions": [
            "What is the target launch date or MVP demo deadline?",
            "Are there fixed phases (Phase 1 MVP vs Phase 2 enhancements) or budget caps?",
        ],
    },
    {
        "area": "Authentication & Roles",
        "keywords": ["login", "signup", "sign up", "auth", "sso", "oauth", "password", "guest checkout"],
        "applies_if": ["user", "customer", "doctor", "patient", "manager", "team", "buy"],
        "category": "Security",
        "description": "Account creation flow, guest access, SSO, and password recovery expectations are unstated.",
        "questions": [
            "Can users proceed as guests, or are accounts/SSO (Google, Microsoft) mandatory?",
            "What distinct user roles exist and what can each role view or edit?",
        ],
    },
    {
        "area": "Data & Compliance",
        "keywords": ["hipaa", "gdpr", "pci", "retention", "audit", "privacy", "consent"],
        "applies_if": ["patient", "doctor", "prescription", "health", "payment", "buy", "sales", "team"],
        "category": "Compliance",
        "description": "Data retention, privacy regulations, and consent handling are not specified.",
        "questions": [
            "Do any regulatory standards apply (e.g., HIPAA, GDPR, PCI-DSS, SOC 2)?",
            "How long should records, prescriptions, or audit logs be retained?",
        ],
    },
]


def _expiry_iso(hours: int) -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()


def verify_verbatim_quote(raw_text: str, quote: Optional[str]) -> Tuple[bool, Optional[int], Optional[int]]:
    """
    CORE MANDATE: Only items with a strict, exact verbatim substring match
    inside the client's original message can be labeled CONFIRMED.
    """
    if not quote or not quote.strip():
        return False, None, None
    idx = raw_text.find(quote)
    if idx != -1:
        return True, idx, idx + len(quote)
    return False, None, None


def _title_from_sentence(sentence: str) -> str:
    low = sentence.lower()
    if "buy products" in low:
        return "E-Commerce Product Purchasing"
    if "e-commerce" in low or "ecommerce" in low or "storefront" in low:
        return "E-Commerce Website Scope"
    if "browse" in low or "category" in low or "photos" in low:
        return "Category Browsing & Product Gallery"
    if "checkout" in low:
        return "Mobile-Friendly Checkout Flow"
    if "video consultation" in low or "book" in low:
        return "Video Consultation Booking"
    if "schedule" in low or "prescription" in low:
        return "Doctor Schedule & Digital Prescriptions"
    if "weekly sales" in low or "kpi" in low or "real time" in low:
        return "Real-Time Sales KPI Dashboard"
    if "export reports" in low or "invite team" in low:
        return "Report Export & Team Invitations"
    cleaned = re.sub(r"^(i want|we need|users should be able to|customers should|build|make it)\s+", "", sentence.strip(), flags=re.I)
    words = cleaned.strip(".!? ").split()
    return " ".join(words[:5]).title() if words else "Stated Requirement"


def _infer_category(sentence: str) -> str:
    low = sentence.lower()
    if any(k in low for k in ["checkout", "buy", "payment", "order", "sales"]):
        return "Commerce"
    if any(k in low for k in ["browse", "category", "photo", "dashboard", "kpi", "view"]):
        return "Product UX"
    if any(k in low for k in ["video", "book", "consultation", "prescription", "schedule"]):
        return "Core Workflow"
    if any(k in low for k in ["export", "invite", "report"]):
        return "Collaboration"
    return "Functional"


def _wire_dependencies(requirements: List[RequirementItem]) -> None:
    """Connect realistic directed dependency chains for NetworkX Ripple Predictor."""
    by_keyword: Dict[str, List[str]] = {}
    for req in requirements:
        blob = f"{req.title} {req.description} {req.category}".lower()
        for key in [
            "e-commerce",
            "purchasing",
            "browse",
            "category",
            "checkout",
            "payment",
            "delivery",
            "admin",
            "auth",
            "deadline",
            "video",
            "prescription",
            "kpi",
            "export",
            "performance",
            "security",
            "vague",
            "compliance",
        ]:
            if key in blob:
                by_keyword.setdefault(key, []).append(req.id)

    def link(src_keys: List[str], tgt_keys: List[str]) -> None:
        sources = []
        targets = []
        for sk in src_keys:
            sources.extend(by_keyword.get(sk, []))
        for tk in tgt_keys:
            targets.extend(by_keyword.get(tk, []))
        for req in requirements:
            if req.id in sources:
                for tid in targets:
                    if tid != req.id and tid not in req.dependencies:
                        req.dependencies.append(tid)

    # E-commerce chain: REQ-001 -> Payments -> Checkout -> Admin / Delivery
    link(["purchasing", "e-commerce"], ["payment", "checkout", "browse"])
    link(["browse", "category"], ["checkout"])
    link(["payment"], ["checkout", "admin", "compliance"])
    link(["checkout"], ["delivery", "admin"])
    link(["auth"], ["admin", "checkout", "prescription", "export"])
    link(["vague", "performance", "security"], ["checkout", "video", "kpi"])
    link(["video"], ["prescription", "payment", "compliance"])
    link(["kpi"], ["export", "admin"])
    link(["admin"], ["deadline"])
    link(["delivery"], ["deadline"])

    # Guarantee at least a connected backbone if custom text has few keywords
    if len(requirements) >= 2 and all(len(r.dependencies) == 0 for r in requirements):
        for idx in range(len(requirements) - 1):
            requirements[idx].dependencies.append(requirements[idx + 1].id)


def _split_sentences(raw_text: str) -> List[str]:
    parts = re.split(r"(?<=[.!?])\s+|\n+", raw_text.strip())
    return [p.strip() for p in parts if p.strip()]


def _extract_vague_terms(text: str) -> List[str]:
    low = text.lower()
    found = []
    for term in VAGUE_TERM_LIBRARY:
        if re.search(rf"\b{re.escape(term)}\b", low):
            found.append(term)
    return found


def _build_deterministic_requirements(
    raw_text: str, default_expiry_hours: int
) -> Tuple[List[RequirementItem], List[str], List[str]]:
    sentences = _split_sentences(raw_text)
    requirements: List[RequirementItem] = []
    req_counter = 1

    def next_id() -> str:
        nonlocal req_counter
        rid = f"REQ-{req_counter:03d}"
        req_counter += 1
        return rid

    # 1. Extract stated requirements & vague term sentences
    for sentence in sentences:
        vague_terms = _extract_vague_terms(sentence)
        is_pure_quality = bool(vague_terms) and any(
            phrase in sentence.lower()
            for phrase in ["make it", "feels ", "must be", "should be", "it should"]
        )

        # Keep concrete stated statements as CONFIRMED only if strictly present verbatim
        if not is_pure_quality:
            verified, q_start, q_end = verify_verbatim_quote(raw_text, sentence)
            status = "CONFIRMED" if verified else "UNCLEAR"
            req = RequirementItem(
                id=next_id(),
                title=_title_from_sentence(sentence),
                description=f"Directly stated client requirement backed by verbatim source text.",
                status=status,
                category=_infer_category(sentence),
                quote=sentence,
                quote_verified=verified,
                quote_start=q_start,
                quote_end=q_end,
                vague_terms=vague_terms,
                expiry_hours=None if verified else default_expiry_hours,
                expires_at=None if verified else _expiry_iso(default_expiry_hours),
                source="ai",
            )
            requirements.append(req)

        # Create dedicated Intent Alternative Explorer card for subjective vague terms
        if vague_terms and (is_pure_quality or len(vague_terms) >= 1):
            # Avoid duplicate vague cards with exact same terms
            existing_vague = {
                tuple(sorted(r.vague_terms))
                for r in requirements
                if r.status == "UNCLEAR" and r.intent_options
            }
            key = tuple(sorted(vague_terms))
            if key not in existing_vague:
                options: List[IntentOption] = []
                # Combine primary recommended option if multiple terms exist
                if len(vague_terms) >= 2:
                    t1, t2 = vague_terms[0], vague_terms[1]
                    summary_parts = []
                    for t in vague_terms[:3]:
                        first = VAGUE_TERM_LIBRARY[t]["options"][0]
                        summary_parts.append(first.label.replace("Option A: ", "").replace(" (Recommended)", ""))
                    options.append(
                        IntentOption(
                            id=f"opt-bundle-a-{req_counter}",
                            label=f"Option A: {' · '.join(summary_parts[:2])} (Recommended)",
                            description=f"Concrete engineering targets resolving: {', '.join(vague_terms)}.",
                            spec_text=f"Adopt measurable targets for {', '.join(vague_terms)}: LCP < 2.0s, TLS 1.3 + OAuth 2.0, and <= 3-click guided UX.",
                            recommended=True,
                        )
                    )
                    options.append(
                        IntentOption(
                            id=f"opt-bundle-b-{req_counter}",
                            label="Option B: Static CDN + Baseline Security",
                            description="Cost-optimized MVP setup using CDN caching, HTTPS, and minimal single-page UX.",
                            spec_text="Serve static assets via global CDN, enforce HTTPS + secure cookies, and ship focused MVP flow.",
                        )
                    )
                    options.append(
                        IntentOption(
                            id=f"opt-bundle-c-{req_counter}",
                            label="Option C: Custom Client SLA Scope",
                            description="Schedule a 20-minute scoping call to lock custom benchmarks before coding.",
                            spec_text="Defer final benchmarks to signed SLA addendum agreed with client stakeholders.",
                        )
                    )
                else:
                    options = [
                        IntentOption(**opt.model_dump())
                        for opt in VAGUE_TERM_LIBRARY[vague_terms[0]]["options"]
                    ]

                verified, q_start, q_end = verify_verbatim_quote(raw_text, sentence)
                req = RequirementItem(
                    id=next_id(),
                    title=f"Vague terms: {', '.join(vague_terms)}",
                    description="Subjective adjectives detected. Select a concrete engineering option to convert into CONFIRMED.",
                    status="UNCLEAR",
                    category="Non-Functional / Quality",
                    quote=sentence if verified else None,
                    quote_verified=verified,
                    quote_start=q_start,
                    quote_end=q_end,
                    vague_terms=vague_terms,
                    intent_options=options,
                    expiry_hours=default_expiry_hours,
                    expires_at=_expiry_iso(default_expiry_hours),
                    source="ai",
                )
                requirements.append(req)

    # 2. Detect omitted / unstated areas -> MISSING/TBC
    low_raw = raw_text.lower()
    omitted_areas: List[str] = []
    all_questions: List[str] = []

    for rule in OMITTED_AREA_RULES:
        applies = any(k in low_raw for k in rule["applies_if"])
        mentioned = any(k in low_raw for k in rule["keywords"])
        if applies and not mentioned:
            omitted_areas.append(rule["area"])
            all_questions.extend(rule["questions"])
            req = RequirementItem(
                id=next_id(),
                title=f"Missing: {rule['area']}",
                description=rule["description"],
                status="MISSING/TBC",
                category=rule["category"],
                quote=None,
                quote_verified=False,
                client_questions=list(rule["questions"]),
                expiry_hours=default_expiry_hours,
                expires_at=_expiry_iso(default_expiry_hours),
                source="ai",
            )
            requirements.append(req)

    # Limit to keep MVP cards super crisp while surfacing all omitted labels
    _wire_dependencies(requirements)
    return requirements, omitted_areas, all_questions


async def _try_llm_parse(raw_text: str, default_expiry_hours: int) -> Optional[Tuple[List[RequirementItem], List[str], List[str], str]]:
    """
    Optional Structured LLM JSON Mode using OpenAI-compatible API if OPENAI_API_KEY is set.
    Every returned quote is STILL strictly verified with exact substring match.
    """
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    if not api_key:
        return None

    base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

    system_prompt = (
        "You are SpidyBrief, an anti-hallucination requirement governance engine. "
        "Parse the client message into strict JSON with keys: "
        "`requirements` (array of {title, description, status ('CONFIRMED'|'UNCLEAR'|'MISSING/TBC'), "
        "category, quote (exact verbatim substring or null), vague_terms (array), client_questions (array)}), "
        "`omitted_areas` (array of strings), and `clarification_questions` (array of strings). "
        "NEVER fabricate a quote. Only label CONFIRMED if quote is copied verbatim from input."
    )

    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                f"{base_url}/chat/completions",
                headers={"Authorization": f"Bearer {api_key}"},
                json={
                    "model": model,
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": raw_text},
                    ],
                    "temperature": 0.1,
                },
            )
            resp.raise_for_status()
            data = json.loads(resp.json()["choices"][0]["message"]["content"])
    except Exception:
        return None

    reqs: List[RequirementItem] = []
    for idx, item in enumerate(data.get("requirements", []), start=1):
        quote = item.get("quote")
        status = item.get("status", "UNCLEAR")
        verified, qs, qe = verify_verbatim_quote(raw_text, quote)
        # Strict mandate enforcement
        if status == "CONFIRMED" and not verified:
            status = "UNCLEAR"
        vague_terms = item.get("vague_terms") or _extract_vague_terms(quote or "")
        options: List[IntentOption] = []
        if status == "UNCLEAR" and vague_terms:
            first_term = vague_terms[0].lower()
            if first_term in VAGUE_TERM_LIBRARY:
                options = [
                    IntentOption(**o.model_dump())
                    for o in VAGUE_TERM_LIBRARY[first_term]["options"]
                ]
        reqs.append(
            RequirementItem(
                id=f"REQ-{idx:03d}",
                title=item.get("title", f"Requirement {idx}"),
                description=item.get("description", ""),
                status=status,
                category=item.get("category", "Functional"),
                quote=quote,
                quote_verified=verified,
                quote_start=qs,
                quote_end=qe,
                vague_terms=vague_terms,
                intent_options=options,
                client_questions=item.get("client_questions", []),
                expiry_hours=None if status == "CONFIRMED" else default_expiry_hours,
                expires_at=None if status == "CONFIRMED" else _expiry_iso(default_expiry_hours),
                source="ai",
            )
        )

    if not reqs:
        return None

    _wire_dependencies(reqs)
    return (
        reqs,
        data.get("omitted_areas", []),
        data.get("clarification_questions", []),
        f"LLM JSON Mode ({model}) + Quote Verification",
    )


async def analyze_brief(
    raw_text: str, default_expiry_hours: int = 48
) -> Tuple[List[RequirementItem], List[str], List[str], str]:
    llm_result = await _try_llm_parse(raw_text, default_expiry_hours)
    if llm_result is not None:
        return llm_result

    reqs, omitted, questions = _build_deterministic_requirements(
        raw_text, default_expiry_hours
    )
    return (
        reqs,
        omitted,
        questions,
        "Deterministic Quote-Backed Engine (Zero-Hallucination Mode)",
    )


def build_project_blueprint(raw_text: str) -> ProjectBlueprint:
    """
    Generate a complete, plain-English Scope & Work Breakdown Blueprint
    from broad prompts (e.g., 'build an e-commerce website').
    Always labeled as PROPOSED / AI-DRAFTED so it never violates the
    strict verbatim quote mandate for CONFIRMED items.
    """
    low = raw_text.lower()

    if any(k in low for k in ["e-commerce", "ecommerce", "buy", "store", "shop", "checkout", "product"]):
        return ProjectBlueprint(
            project_type="E-Commerce Storefront & Order Platform",
            executive_summary=(
                "Complete online shopping platform covering product discovery, cart and checkout, "
                "secure payments, order fulfillment, customer accounts, and an admin back-office."
            ),
            estimated_timeline="4–6 weeks (MVP) · 8–10 weeks (Full Production)",
            core_modules=[
                BlueprintModule(
                    name="Storefront & Product Catalog",
                    description="Customer-facing shopping pages optimized for mobile and speed.",
                    tasks=["Home & featured collections", "Category filters & search", "Product detail gallery & variants", "SEO meta & image CDN"],
                ),
                BlueprintModule(
                    name="Cart & Checkout Flow",
                    description="Frictionless multi-step or single-page purchasing experience.",
                    tasks=["Persistent cart state", "Address & shipping selection", "Promo codes & tax summary", "Order confirmation receipt"],
                ),
                BlueprintModule(
                    name="Payment & Tax Integration",
                    description="PCI-scoped gateway integration with failure and refund handling.",
                    tasks=["Stripe / Razorpay / UPI checkout", "Webhook signature verification", "Invoice generation", "Refund & dispute flow"],
                ),
                BlueprintModule(
                    name="Order Fulfillment & Tracking",
                    description="Shipping calculation and real-time status notifications.",
                    tasks=["Flat-rate or courier API rates", "Order status pipeline", "Email/SMS dispatch alerts", "Returns & exchanges"],
                ),
                BlueprintModule(
                    name="Admin & Inventory Dashboard",
                    description="Role-based back-office for operations teams.",
                    tasks=["Product CRUD & stock alerts", "Order management & refunds", "Customer lookup & export", "Sales KPIs & audit log"],
                ),
                BlueprintModule(
                    name="Auth, Security & Deployment",
                    description="Accounts, hardening, monitoring, and launch readiness.",
                    tasks=["JWT / OAuth 2.0 + guest checkout", "TLS 1.3 & rate limiting", "Automated DB backups", "CI/CD staging + production"],
                ),
            ],
            recommended_stack={
                "Frontend": "React / Next.js + Tailwind CSS",
                "Backend": "FastAPI / Node.js REST API",
                "Database": "PostgreSQL / MongoDB + Redis cache",
                "Payments": "Stripe or Razorpay (PCI-compliant)",
                "Hosting": "Vercel + Render / AWS / Cloudflare CDN",
            },
            phases=[
                BlueprintPhase(phase="Phase 1 · Core Storefront MVP", duration="Weeks 1–2", deliverables=["Database schema & auth", "Catalog, search & product pages", "Cart state"]),
                BlueprintPhase(phase="Phase 2 · Checkout & Payments", duration="Weeks 3–4", deliverables=["Checkout flow", "Gateway webhooks & receipts", "Email notifications"]),
                BlueprintPhase(phase="Phase 3 · Admin & Fulfillment", duration="Weeks 5–6", deliverables=["Inventory admin panel", "Shipping/tracking integration", "QA & load testing"]),
                BlueprintPhase(phase="Phase 4 · Launch & Monitoring", duration="Week 7+", deliverables=["Production deploy", "Analytics & error tracking", "Client handoff docs"]),
            ],
        )

    if any(k in low for k in ["telehealth", "doctor", "patient", "clinic", "prescription", "consultation"]):
        return ProjectBlueprint(
            project_type="Telehealth Clinic & Consultation Platform",
            executive_summary=(
                "HIPAA-conscious virtual care portal connecting patients and doctors for "
                "appointment booking, live video visits, digital prescriptions, and medical records."
            ),
            estimated_timeline="6–8 weeks (MVP) · 10–12 weeks (Compliant Launch)",
            core_modules=[
                BlueprintModule(name="Patient Portal & Booking", description="Accessible appointment scheduling and reminders.", tasks=["Doctor discovery & availability", "Booking calendar & reschedule", "SMS/email visit reminders", "Intake questionnaire"]),
                BlueprintModule(name="Video Consultation Room", description="Browser-based real-time audio/video sessions.", tasks=["WebRTC / LiveKit integration", "Waiting room & device check", "In-call chat & file share", "Session disconnect fallback"]),
                BlueprintModule(name="Doctor Console & Prescriptions", description="Clinical workspace for schedules and digital Rx.", tasks=["Daily appointment queue", "Patient history summary", "PDF digital prescription builder", "Follow-up scheduling"]),
                BlueprintModule(name="Billing, Privacy & Compliance", description="Protected health data and consultation payments.", tasks=["Role-based access (Patient/Doctor/Admin)", "Encrypted record storage", "Audit log of chart access", "Consultation fee gateway"]),
            ],
            recommended_stack={
                "Frontend": "React + Accessible High-Contrast UI",
                "Backend": "FastAPI + Pydantic v2",
                "Video": "LiveKit / Twilio Video / Daily.co",
                "Database": "Encrypted PostgreSQL / MongoDB",
                "Compliance": "TLS 1.3, audit logging, consent tracking",
            },
            phases=[
                BlueprintPhase(phase="Phase 1 · Accounts & Booking", duration="Weeks 1–2", deliverables=["Patient/Doctor auth & roles", "Availability calendar", "Booking API"]),
                BlueprintPhase(phase="Phase 2 · Video & Prescriptions", duration="Weeks 3–5", deliverables=["Live video room", "Digital Rx PDF export", "Notification pipeline"]),
                BlueprintPhase(phase="Phase 3 · Compliance & Launch", duration="Weeks 6–8", deliverables=["Security audit & access logs", "Senior usability QA", "Production rollout"]),
            ],
        )

    if any(k in low for k in ["dashboard", "saas", "kpi", "sales", "analytics", "report"]):
        return ProjectBlueprint(
            project_type="B2B SaaS Analytics & Reporting Hub",
            executive_summary=(
                "Multi-tenant SaaS dashboard for tracking real-time KPIs, inviting team members, "
                "exporting executive reports, and managing role-based workspace access."
            ),
            estimated_timeline="4–6 weeks (MVP)",
            core_modules=[
                BlueprintModule(name="Metrics & Visualization Engine", description="Interactive real-time KPI charts and date filters.", tasks=["Executive KPI cards", "Time-series & breakdown charts", "Custom date ranges & drilldowns", "Cached aggregation endpoints"]),
                BlueprintModule(name="Team Workspaces & RBAC", description="Multi-user invites and permission tiers.", tasks=["Email invite tokens", "Admin / Manager / Viewer roles", "Workspace switching", "SSO / OAuth 2.0 option"]),
                BlueprintModule(name="Report Export & Alerts", description="Scheduled PDF/CSV exports and threshold alerts.", tasks=["CSV & ReportLab PDF export", "Scheduled digest emails", "KPI drop/spike alerts", "Shareable read-only links"]),
                BlueprintModule(name="Billing & Integrations", description="Future-ready REST API, webhooks, and subscriptions.", tasks=["Versioned OpenAPI endpoints", "Outbound webhooks", "Subscription tier hooks", "Usage analytics"]),
            ],
            recommended_stack={
                "Frontend": "React + Tailwind + Recharts",
                "Backend": "FastAPI + Async Workers",
                "Database": "PostgreSQL / ClickHouse / MongoDB",
                "Auth": "JWT + OAuth 2.0 + RBAC",
            },
            phases=[
                BlueprintPhase(phase="Phase 1 · Core Dashboard", duration="Weeks 1–2", deliverables=["Auth & workspace model", "KPI aggregation API", "Interactive charts"]),
                BlueprintPhase(phase="Phase 2 · Collaboration & Export", duration="Weeks 3–4", deliverables=["Team email invites", "PDF/CSV exports", "Role permissions"]),
                BlueprintPhase(phase="Phase 3 · Polish & Launch", duration="Weeks 5–6", deliverables=["Webhook API", "Performance caching", "Production deploy"]),
            ],
        )

    return ProjectBlueprint(
        project_type="Custom Full-Stack Web Application",
        executive_summary=(
            "End-to-end web application tailored to the client's brief, covering core user flows, "
            "data persistence, access control, admin controls, testing, and production deployment."
        ),
        estimated_timeline="4–6 weeks (MVP)",
        core_modules=[
            BlueprintModule(name="Core User Interface", description="Responsive frontend views for primary user journeys.", tasks=["Information architecture & wireframes", "Responsive components", "Form validation & empty states"]),
            BlueprintModule(name="Backend API & Database", description="Validated API layer and persistent storage.", tasks=["Schema modeling", "REST endpoints with validation", "Error handling & logging"]),
            BlueprintModule(name="Auth, Security & Admin", description="Protected access and operational controls.", tasks=["Authentication & roles", "HTTPS & rate limiting", "Admin management view"]),
            BlueprintModule(name="QA & Deployment", description="Testing, CI/CD, and monitoring before launch.", tasks=["Automated tests", "Staging & production deploy", "Handoff documentation"]),
        ],
        recommended_stack={
            "Frontend": "React + Tailwind CSS",
            "Backend": "FastAPI (Python) + Pydantic v2",
            "Database": "MongoDB or PostgreSQL",
            "Hosting": "Cloud PaaS + CDN",
        },
        phases=[
            BlueprintPhase(phase="Phase 1 · Architecture & MVP", duration="Weeks 1–2", deliverables=["Data model", "Core UI screens", "Primary API routes"]),
            BlueprintPhase(phase="Phase 2 · Integrations & Admin", duration="Weeks 3–4", deliverables=["Auth & roles", "Admin panel", "Notifications"]),
            BlueprintPhase(phase="Phase 3 · QA & Launch", duration="Weeks 5–6", deliverables=["End-to-end testing", "Deployment", "Documentation"]),
        ],
    )
