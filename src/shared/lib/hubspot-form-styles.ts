/**
 * HubSpot form styles — single source of truth for ALL form variants.
 * `hubspotFormStyles`   — standard forms (canvas bg, ink text)
 * `newsletterFormStyles` — white-on-dark variant (transparent bg, white text)
 *
 * Architecture: tokens → bases → composed mixins → CSS rules.
 * Change a size/font/color in ONE place — propagates everywhere.
 */

// ── Design tokens ──
const SUPPLY = '"Supply", system-ui, sans-serif';
const NEUE = '"NeueMontreal", system-ui, sans-serif';
const ERROR = "var(--destructive)";
const FS_XS = "0.75rem"; // labels, descriptions, legal
const FS_SM = "0.875rem"; // inputs, options, checkbox labels
const FS_BTN = "0.84375rem"; // submit buttons
const BTN_H = "3rem"; // h-12 — matches Button standard
const BTN_PX = "2rem"; // px-8 — matches Button standard
const WHITE = "rgba(255, 255, 255, 0.8)";

/** Append `!important` to each declaration and join. */
const imp = (...d: string[]) =>
  d.map((s) => `${s} !important`).join("; ") + ";";

// ── Typography bases ──
const supply = imp(`font-family: ${SUPPLY}`, "text-transform: uppercase");
const supplyXS = `${supply} ${imp(`font-size: ${FS_XS}`, "color: var(--ink)")}`;
const supplySM = `${supply} ${imp(`font-size: ${FS_SM}`, "color: var(--ink)")}`;
const neueBody = imp(
  `font-family: ${NEUE}`,
  `font-size: ${FS_SM}`,
  "color: var(--ink)"
);
const labelExtra = imp(
  "font-weight: 500",
  "line-height: 110%",
  "letter-spacing: -1.12px"
);
const checkLabel = imp(
  "display: flex",
  "align-items: center",
  `font-size: ${FS_SM}`,
  "text-transform: none",
  "letter-spacing: normal",
  "cursor: pointer"
);

// ── Input styling ──
const inputBox = imp(
  "background: var(--input-background)",
  "border: 1px solid var(--input-border)",
  "border-radius: 0"
);
const inputFocus = imp(
  "background: var(--input-background)",
  "border-color: var(--border)"
);

// ── Submit button base (shared between standard + newsletter) ──
const submitBase = imp(
  `height: ${BTN_H}`,
  `padding: 0 ${BTN_PX}`,
  "border-radius: 0",
  "cursor: pointer",
  `font-size: ${FS_BTN}`,
  "font-weight: 400",
  "line-height: 92%",
  "letter-spacing: -1.08px",
  "transition: all 0.15s ease",
  "outline: none"
);
const submitLayout = imp(
  "display: inline-flex",
  "align-items: center",
  "justify-content: center",
  "white-space: nowrap",
  "gap: 7px"
);
const submitDisabled = imp(
  "pointer-events: none",
  "cursor: not-allowed",
  "opacity: 0.3",
  "filter: grayscale(1)",
  "border-color: transparent"
);

// ── Error label (shared) ──
const errorLabel = imp(
  `color: ${ERROR}`,
  "font-family: unset",
  `font-size: ${FS_XS}`,
  "text-transform: none",
  "letter-spacing: normal",
  "opacity: 0.9"
);

// ── Selector aliases ──
const F = ".custom-hubspot-form";
const N = ".newsletter-hubspot-form";
const INPUTS = `${F} input[type="email"], ${F} input[type="text"], ${F} input[type="tel"], ${F} input[type="number"]`;
const INPUTS_DATE = `${INPUTS}, ${F} input[type="date"], ${F} .hsfc-DateInput`;
const ALL_FIELDS = `${INPUTS_DATE}, ${F} select, ${F} textarea`;
const SUBMIT = `.custom-submit-btn, ${F} input[type="submit"], ${F} button[type="submit"]`;
const N_SUBMIT = `.newsletter-submit-btn, ${N} input[type="submit"]`;

// ═══════════════════════════════════════════════════════════════
// Standard form styles
// ═══════════════════════════════════════════════════════════════
export const hubspotFormStyles = `
  ${F} { width: 100%; }
  .hsfc-Step__Content { background-color: var(--canvas) !important; padding: 0 !important; }
  ${F} .hs-form-field { margin-bottom: 24px !important; }

  /* Labels */
  ${F} label { display: block !important; ${supplyXS} ${labelExtra} margin-bottom: 6px !important; }
  ${F} label.hs-error-msg { ${errorLabel} margin-top: 4px !important; }
  ${F} legend { opacity: 0.5; font-size: ${FS_XS}; margin-top: -4px; margin-bottom: 6px; }

  /* Inputs */
  ${ALL_FIELDS} {
    width: 100% !important; padding: 12px !important; ${inputBox} ${neueBody}
    outline: none !important; box-shadow: none !important; transition: border-color 0.15s ease !important;
  }
  ${F} textarea { min-height: 80px !important; resize: vertical !important; }
  ${F} select { appearance: auto !important; cursor: pointer !important; }

  /* Dropdown (Editor 2.0) */
  ${F} .hsfc-DropdownInput__Caret, ${F} .hsfc-DropdownInput__Caret span, ${F} .hsfc-DropdownInput__Caret svg {
    color: var(--ink) !important; fill: var(--ink) !important; border-top-color: var(--ink) !important;
    border-bottom-color: transparent !important; border-left-color: transparent !important; border-right-color: transparent !important;
  }
  ${F} .hsfc-DropdownOptions { ${inputBox} ${supplySM} }
  ${F} .hsfc-DropdownOptions__Search { display: none !important; }
  ${F} .hsfc-DropdownOptions input[type="text"] { ${inputBox} font-family: ${NEUE} !important; text-transform: none !important; }
  ${F} .hsfc-DropdownOptions [role="option"] { ${supplySM} cursor: pointer !important; }
  .dark ${F} .hsfc-DropdownOptions [role="option"] { color: var(--canvas) !important; }

  /* Focus */
  ${ALL_FIELDS.split(", ")
    .map((s) => s + ":focus")
    .join(", ")} { ${inputFocus} }

  /* Filled */
  ${F} input[type="email"]:not(:placeholder-shown),
  ${F} input[type="text"]:not(.hsfc-DateInput):not(:placeholder-shown),
  ${F} input[type="tel"]:not(:placeholder-shown),
  ${F} input[type="number"]:not(:placeholder-shown),
  ${F} .hsfc-DateInput[data-filled] { ${inputFocus} }

  /* Autofill */
  ${INPUTS.split(", ")
    .map((s) => [
      s + ":-webkit-autofill",
      s + ":-webkit-autofill:hover",
      s + ":-webkit-autofill:focus",
    ])
    .flat()
    .join(",\n  ")} {
    -webkit-box-shadow: 0 0 0px 1000px var(--input-background) inset !important;
    box-shadow: 0 0 0px 1000px var(--input-background) inset !important;
    -webkit-text-fill-color: var(--alt) !important;
    border-color: var(--border) !important; transition: background-color 5000s ease-in-out 0s !important;
  }

  /* Checkbox & Radio (legacy) */
  ${F} input[type="checkbox"], ${F} input[type="radio"] { accent-color: var(--ink) !important; cursor: pointer !important; }
  ${F} .hs-form-checkbox label, ${F} .hs-form-radio label { ${checkLabel} gap: 8px !important; }

  /* Checkbox & Radio (Editor 2.0) */
  ${F} .hsfc-CheckboxFieldGroup__Options { display: flex !important; flex-direction: column !important; gap: 12px !important; margin-top: 18px !important; }
  ${F} .hsfc-CheckboxFieldGroup__Options label { ${checkLabel} gap: 10px !important; line-height: 1.4 !important; }
  ${F} .hsfc-CheckboxInput {
    -webkit-appearance: none !important; -moz-appearance: none !important; appearance: none !important;
    width: 18px !important; height: 18px !important; min-width: 18px !important; ${inputBox}
    cursor: pointer !important; position: relative !important; margin: 0 !important; vertical-align: middle !important;
  }
  ${F} .hsfc-CheckboxInput::after { display: none !important; }
  ${F} .hsfc-CheckboxInput:checked { background: var(--alt) !important; border-color: var(--alt) !important; }
  ${F} .hsfc-CheckboxInput:checked::before {
    content: "" !important; display: block !important; position: absolute !important;
    top: 2px !important; left: 5px !important; width: 5px !important; height: 10px !important;
    border: solid var(--canvas) !important; border-width: 0 2px 2px 0 !important; transform: rotate(45deg) !important;
  }

  /* Rich text (Editor 2.0) */
  ${F} .hsfc-RichText, ${F} .hsfc-RichText p, ${F} .hsfc-RichText span {
    font-family: ${NEUE} !important; font-size: 1rem !important; color: var(--ink) !important; line-height: 1.5 !important;
  }

  /* Invalid (legacy v2) */
  ${F} input.invalid, ${F} textarea.invalid, ${F} select.invalid { border-color: ${ERROR} !important; background-color: color-mix(in oklch, ${ERROR} 5%, var(--input-background)) !important; }

  /* Error & Invalid (Editor 2.0) — override HubSpot's internal CSS variables */
  ${F} {
    --hsf-erroralert__color: ${ERROR};
    --hsf-global__error-color: ${ERROR};
  }
  ${F} .hsfc-ErrorAlert { ${errorLabel} }
  ${F} [aria-invalid="true"],
  ${F} :has(> .hsfc-ErrorAlert) .hsfc-TextInput,
  ${F} :has(> .hsfc-ErrorAlert) .hsfc-DropdownInput,
  ${F} :has(> .hsfc-ErrorAlert) textarea {
    --hsf-field-input__border-color: ${ERROR} !important;
    border-color: ${ERROR} !important;
    background-color: color-mix(in oklch, ${ERROR} 5%, var(--input-background)) !important;
  }

  /* Submit */
  ${SUBMIT} {
    width: auto !important; margin-top: 1.5rem !important; ${submitLayout} ${submitBase} ${supply}
    background-color: var(--alt) !important; color: var(--canvas) !important;
    border: 1px solid transparent !important;
  }
  ${SUBMIT.split(", ")
    .map((s) => s + ":hover")
    .join(", ")} { background-color: var(--hover-alt) !important; }
  ${SUBMIT.split(", ")
    .map((s) => s + ":focus-visible")
    .join(
      ", "
    )} { box-shadow: 0 0 0 2px var(--canvas), 0 0 0 4px var(--alt) !important; }
  ${SUBMIT.split(", ")
    .map((s) => s + ":disabled")
    .join(
      ", "
    )} { ${submitDisabled} background-color: var(--surface) !important; color: var(--ink) !important; }

  /* Helper / description */
  ${F} .hsfc-FieldDescription, ${F} .hsfc-FieldDescription span { ${supplyXS} }
  ${F} .hs-field-desc { font-size: ${FS_XS} !important; opacity: 0.6 !important; margin-top: 4px !important; }

  /* GDPR / Legal */
  ${F} .legal-consent-container { font-size: ${FS_XS} !important; opacity: 0.7 !important; color: var(--ink) !important; }
  ${F} .legal-consent-container a { color: var(--ink) !important; text-decoration: underline !important; }
`;

// ═══════════════════════════════════════════════════════════════
// Newsletter variant (white-on-dark, transparent bg)
// Reuses: SUPPLY, ERROR, FS_*, BTN_*, supply, submitBase, submitDisabled, errorLabel
// ═══════════════════════════════════════════════════════════════
export const newsletterFormStyles = `
  ${N} { width: 100%; }
  ${N} .hs-form-field { margin-bottom: 20px !important; }

  /* Labels */
  ${N} label {
    ${supply} font-size: ${FS_SM} !important; font-weight: 500 !important;
    letter-spacing: 0.28px !important; color: white !important;
  }
  ${N} label.hs-error-msg { ${errorLabel} }
  ${N} legend { opacity: 0.5; font-size: ${FS_XS}; margin-top: -8px; margin-bottom: 4px; }

  /* Inputs (full border, transparent bg) */
  ${N} input[type="email"], ${N} input[type="text"] {
    width: 100% !important; padding: 12px !important; background: transparent !important;
    border: 1px solid ${WHITE} !important; border-radius: 0 !important;
    color: #fff !important; font-size: ${FS_SM} !important;
    outline: none !important; box-shadow: none !important;
    transition: border-color 0.15s ease !important;
  }
  ${N} input[type="email"]::placeholder, ${N} input[type="text"]::placeholder { color: rgba(255, 255, 255, 0.7) !important; }
  ${N} input[type="text"]:focus, ${N} input[type="email"]:focus {
    background: transparent !important; border-color: #fff !important; outline: none !important;
  }
  ${N} input[type="email"]:valid, ${N} input[type="text"]:valid {
    background: transparent !important; background-image: none !important;
    border: 1px solid ${WHITE} !important; padding-right: 12px !important;
  }

  /* Error & Invalid */
  ${N} { --hsf-erroralert__color: ${ERROR}; --hsf-global__error-color: ${ERROR}; }
  ${N} .hsfc-ErrorAlert { ${errorLabel} }
  ${N} input.invalid,
  ${N} [aria-invalid="true"] {
    border-color: ${ERROR} !important;
    background-color: color-mix(in oklch, ${ERROR} 8%, transparent) !important;
  }

  /* Submit (outline on dark bg) */
  ${N_SUBMIT} {
    width: 100% !important; margin-top: 20px !important; ${submitBase} ${supply}
    background-color: transparent !important; color: #fff !important;
    border: 1px solid ${WHITE} !important;
  }
  ${N_SUBMIT.split(", ")
    .map((s) => s + ":hover")
    .join(", ")} { background-color: rgba(255, 255, 255, 0.15) !important; }
  ${N_SUBMIT.split(", ")
    .map((s) => s + ":focus-visible")
    .join(
      ", "
    )} { box-shadow: 0 0 0 2px transparent, 0 0 0 4px ${WHITE} !important; }
  ${N_SUBMIT.split(", ")
    .map((s) => s + ":disabled")
    .join(", ")} { ${submitDisabled} }
`;
