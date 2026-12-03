-- Seed public business proposal templates for ProposalPro AI

insert into public.proposal_templates (
  id, user_id, is_public, name, category, business_category, description, tone, estimated_value,
  executive_summary, problem_statement, proposed_solution, deliverables, roi_metrics, timeline, pricing_items, terms
) values
(
  '11111111-1111-4111-8111-111111111101',
  null,
  true,
  'Strategic B2B Partnership & Revenue Expansion',
  'Business Strategy',
  'Strategic Partnership',
  'Joint go-to-market charter, co-selling framework, commercial SLA targets, and revenue-share model for enterprise partnerships.',
  'executive',
  45000,
  'This business proposal establishes a structured strategic partnership designed to unlock enterprise pipeline across key vertical markets. By combining joint distribution, co-branded executive enablement, and shared commercial KPIs, both organizations project measurable net-new ARR within 90 days.',
  'Independent enterprise acquisition cycles require 6+ months of outbound effort and duplicated solution engineering, limiting market velocity.',
  'We propose a 12-week joint commercial launch combining bundled enterprise offerings, aligned sales incentives, and shared executive governance.',
  '["Joint Go-To-Market & Co-Selling Charter", "Bundled Commercial Pricing & Margin Schedule", "Sales Enablement Playbook & Executive Deck", "Shared Pipeline Attribution Dashboard", "90-Day Joint Account Expansion Plan"]'::jsonb,
  '[
    {"label": "Projected Net-New ARR", "value": "$420K", "detail": "First 12 months joint pipeline"},
    {"label": "Sales Cycle Reduction", "value": "-35%", "detail": "Via partner executive introductions"},
    {"label": "Target Payback Period", "value": "3 Months", "detail": "From commercial launch date"}
  ]'::jsonb,
  '[
    {"phase": "Phase 1", "duration": "Weeks 1–2", "milestone": "Commercial Charter & Alignment", "description": "Finalize revenue-share structure, territory rules, and SLA terms."},
    {"phase": "Phase 2", "duration": "Weeks 3–6", "milestone": "Enablement & Co-Sell Launch", "description": "Train field sales teams, publish joint collateral, and target top 25 accounts."},
    {"phase": "Phase 3", "duration": "Weeks 7–12", "milestone": "Pipeline Scaling & QBR", "description": "Execute joint executive briefings and conduct first Quarterly Business Review."}
  ]'::jsonb,
  '[
    {"id": "item-1", "name": "Partnership Strategy & Commercial Structuring", "description": "Pricing architecture, partner tiers, and executive governance", "quantity": 1, "unit_price": 12000, "optional": false, "selected": true},
    {"id": "item-2", "name": "Co-Selling Enablement & GTM Launch Program", "description": "Sales playbooks, joint collateral, and field team workshops", "quantity": 1, "unit_price": 18000, "optional": false, "selected": true},
    {"id": "item-3", "name": "Joint Account Pilot & Attribution Operations", "description": "CRM deal-registration setup and top-25 account campaign", "quantity": 1, "unit_price": 15000, "optional": false, "selected": true},
    {"id": "item-4", "name": "Ongoing Quarterly Partner Advisory Retainer", "description": "Monthly pipeline reviews & executive sponsor alignment", "quantity": 1, "unit_price": 5500, "optional": true, "selected": false}
  ]'::jsonb,
  '40% mobilization deposit upon execution, 30% upon Phase 2 sales enablement launch, 30% at Week 12 QBR sign-off. Net 14 payment terms.'
),
(
  '11111111-1111-4111-8111-111111111102',
  null,
  true,
  'Enterprise Operations & AI Transformation Proposal',
  'Consulting & AI',
  'B2B Consulting',
  'End-to-end operating model audit, AI workflow automation, Supabase data backbone, and executive KPI governance.',
  'technical',
  28500,
  'Unlock measurable operational leverage by standardizing core revenue workflows and embedding auditable AI automation across quoting, intake, and executive reporting.',
  'Manual proposal assembly, fragmented spreadsheets, and disconnected handoffs consume senior team capacity and introduce costly turnaround delays.',
  'We will execute a 6-week transformation sprint combining process redesign, Supabase Postgres + RLS architecture, and an auditable AI proposal workflow.',
  '["Executive operating audit & unit-economics baseline", "Automated AI quoting & business proposal pipeline", "Supabase database schema, Auth & RLS governance", "Real-time leadership KPI & pipeline console", "Department training workshops & SOP runbooks"]'::jsonb,
  '[
    {"label": "Projected 12-Mo ROI", "value": "4.1x", "detail": "Efficiency & faster deal close"},
    {"label": "Turnaround Speed", "value": "12x Faster", "detail": "3 hours reduced to under 15 mins"},
    {"label": "Hours Reclaimed", "value": "24 hrs/wk", "detail": "Across account & ops teams"}
  ]'::jsonb,
  '[
    {"phase": "Phase 1", "duration": "Week 1", "milestone": "Operations Audit & KPI Spec", "description": "Stakeholder interviews, bottleneck quantification, and ROI baseline."},
    {"phase": "Phase 2", "duration": "Weeks 2–4", "milestone": "Workflow Automation & Data Stack", "description": "Build Supabase backend, AI endpoints, and human-in-the-loop review UI."},
    {"phase": "Phase 3", "duration": "Weeks 5–6", "milestone": "Rollout & Team Enablement", "description": "Production cutover, QA sign-off, and leadership training."}
  ]'::jsonb,
  '[
    {"id": "item-1", "name": "Operational Audit & Transformation Blueprint", "description": "Workflow mapping, ROI modeling, and system specification", "quantity": 1, "unit_price": 6500, "optional": false, "selected": true},
    {"id": "item-2", "name": "AI Automation & Supabase Platform Implementation", "description": "Production database, Edge AI integration, and executive portal", "quantity": 1, "unit_price": 22000, "optional": false, "selected": true},
    {"id": "item-3", "name": "Quarterly Optimization & Governance Retainer", "description": "Ongoing KPI tuning and priority SLA support", "quantity": 1, "unit_price": 3500, "optional": true, "selected": false}
  ]'::jsonb,
  '50% upon kickoff, 50% upon production benchmark acceptance. All intellectual property transfers 100% to client upon final payment.'
),
(
  '11111111-1111-4111-8111-111111111103',
  null,
  true,
  'Commercial Growth & Market Expansion Retainer',
  'Growth & Marketing',
  'Commercial Retainer',
  'ICP repositioning, enterprise demand generation, flagship web conversion overhaul, and quarterly pipeline targets.',
  'bold',
  18000,
  'Your market positioning and buyer journey are your highest-leverage growth engines. We craft unmistakable B2B value propositions paired with an executive digital presence built to convert enterprise decision-makers.',
  'Generic messaging and inconsistent sales collateral under-communicate commercial ROI, suppressing qualified demo volume and lengthening sales cycles.',
  'Through buyer research, sharp commercial messaging, and high-converting digital touchpoints, we will elevate conversion rates and build repeatable inbound pipeline.',
  '["ICP positioning & enterprise value proposition playbook", "Flagship conversion site & interactive ROI calculator", "Sales deck, one-pagers & proposal template suite", "CRM attribution tracking & pipeline reporting"]'::jsonb,
  '[
    {"label": "Conversion Lift", "value": "+42%", "detail": "Target qualified demo rate"},
    {"label": "Pipeline Velocity", "value": "1.8x", "detail": "Faster buyer evaluation cycle"},
    {"label": "Payback Period", "value": "60 Days", "detail": "Based on 2 net-new deals"}
  ]'::jsonb,
  '[
    {"phase": "Phase 1", "duration": "Week 1", "milestone": "Buyer Interviews & Positioning", "description": "Customer discovery, competitive differentiation, and messaging."},
    {"phase": "Phase 2", "duration": "Weeks 2–3", "milestone": "Collateral & Digital Experience", "description": "Design and build conversion assets and executive proposal kit."},
    {"phase": "Phase 3", "duration": "Week 4", "milestone": "Launch & Attribution QA", "description": "CRM integration, analytics verification, and campaign launch."}
  ]'::jsonb,
  '[
    {"id": "item-1", "name": "Commercial Positioning & Messaging Playbook", "description": "ICP framework, buyer objections guide, and executive copy", "quantity": 1, "unit_price": 5500, "optional": false, "selected": true},
    {"id": "item-2", "name": "Digital Conversion & Sales Collateral Suite", "description": "Flagship web pages, interactive ROI tools, and proposal kit", "quantity": 1, "unit_price": 12500, "optional": false, "selected": true}
  ]'::jsonb,
  '50% deposit to reserve sprint dates, 50% prior to production cutover. Two consolidated revision rounds included per milestone.'
)
on conflict (id) do nothing;
