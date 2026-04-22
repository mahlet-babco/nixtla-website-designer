"use client";

import { useEffect, useState, useCallback } from "react";

declare global {
  interface Window {
    hbspt?: any;
  }
}

interface HubSpotFormOptions {
  portalId: string;
  formId: string;
  region: string;
  target: string;
  /** Use Editor 2.0 declarative embed instead of legacy v2. Default: false */
  newForm?: boolean;
  /** When newForm: true — use developer embed (inline HTML) vs iframe. Default: true */
  developer?: boolean;
  // Legacy-only options (ignored when newForm is true)
  cssClass?: string;
  submitButtonClass?: string;
  css?: string;

  onFormReady?: (...args: any[]) => void;
}

// ── Legacy v2 shared state ──
const initializedTargets = new Set<string>();
let legacyScriptLoaded = false;

export function useHubSpotForm(options: HubSpotFormOptions) {
  const [isReady, setIsReady] = useState(false);
  const markReady = useCallback(() => setIsReady(true), []);

  // ── Editor 2.0 path ──
  useEffect(() => {
    const {
      newForm,
      portalId,
      formId,
      region,
      target,
      developer = true,
    } = options;

    if (!newForm) return;

    const scriptSrc = developer
      ? `https://js.hsforms.net/forms/embed/developer/${portalId}.js`
      : `https://js.hsforms.net/forms/embed/${portalId}.js`;

    if (!document.querySelector(`script[src="${scriptSrc}"]`)) {
      const script = document.createElement("script");
      script.src = scriptSrc;
      script.defer = true;
      document.head.appendChild(script);
    }

    const container = document.querySelector(target);
    if (!container) return;

    container.classList.add("custom-hubspot-form");

    // Clear stale content and create the declarative div imperatively
    // so HubSpot's island-runtime detects it on SPA navigation.
    container.innerHTML = "";

    const formDiv = document.createElement("div");
    formDiv.className = developer ? "hs-form-html" : "hs-form-frame";
    formDiv.dataset.region = region;
    formDiv.dataset.formId = formId;
    formDiv.dataset.portalId = portalId;
    container.appendChild(formDiv);

    let dateCheckInterval: ReturnType<typeof setInterval> | undefined;

    const observer = new MutationObserver(() => {
      const rendered =
        container.querySelector("form") || container.querySelector("iframe");
      if (rendered) {
        markReady();
        observer.disconnect();

        // Start date polling only after form renders and only if date inputs exist
        const hasDateInputs = container.querySelector(".hsfc-DateInput");
        if (hasDateInputs) {
          dateCheckInterval = setInterval(() => {
            container
              .querySelectorAll<HTMLInputElement>(".hsfc-DateInput")
              .forEach((input) => {
                if (input.value && input.value !== input.placeholder) {
                  input.setAttribute("data-filled", "");
                } else {
                  input.removeAttribute("data-filled");
                }
              });
          }, 500);
        }
      }
    });

    observer.observe(container, { childList: true, subtree: true });

    const timeout = setTimeout(() => observer.disconnect(), 15_000);

    return () => {
      observer.disconnect();
      clearTimeout(timeout);
      if (dateCheckInterval) clearInterval(dateCheckInterval);
      container.classList.remove("custom-hubspot-form");
      container.innerHTML = "";
    };
  }, [
    markReady,
    options.portalId,
    options.formId,
    options.region,
    options.target,
    options.developer,
    options.newForm,
  ]);

  // ── Legacy v2 path ──
  useEffect(() => {
    const {
      newForm,
      target,
      portalId,
      formId,
      region,
      cssClass,
      submitButtonClass,
      onFormReady,
    } = options;

    if (newForm) return;

    initializedTargets.delete(target);

    const initializeForm = () => {
      /* istanbul ignore next -- dedup guard for concurrent calls */
      if (initializedTargets.has(target)) return;
      if (!document.querySelector(target)) return;
      if (document.querySelector(`${target} .hs-form`)) {
        initializedTargets.add(target);
        markReady();
        return;
      }
      if (!window.hbspt?.forms) return;

      try {
        window.hbspt.forms.create({
          ...options,
          css: options.css ?? "",
          cssRequired: "",
          cssClass: options.cssClass ?? "custom-hubspot-form",
          submitButtonClass: options.submitButtonClass ?? "custom-submit-btn",
          onFormReady: (...args: unknown[]) => {
            markReady();
            onFormReady?.(...args);
          },
        });
        initializedTargets.add(target);
      } catch (error) {
        console.warn("HubSpot form creation error:", error);
      }
    };

    let script: HTMLScriptElement | undefined;
    const HSFORMS_SCRIPT = `//js.hsforms.net/forms/embed/v2.js`;

    if (!document.querySelector(`script[src="${HSFORMS_SCRIPT}"]`)) {
      script = document.createElement("script");
      script.src = HSFORMS_SCRIPT;
      script.type = "text/javascript";
      script.defer = true;
      document.head.appendChild(script);
    } else {
      legacyScriptLoaded = true;
    }

    if (legacyScriptLoaded || window.hbspt) {
      setTimeout(initializeForm, 100);
    } else if (script) {
      script.onload = () => {
        legacyScriptLoaded = true;
        setTimeout(initializeForm, 100);
      };
    }

    const checkInterval = setInterval(() => {
      const container = document.querySelector(target);
      if (!container) return;

      if (container.querySelector(".hs-form")) {
        markReady();
        clearInterval(checkInterval);
        return;
      }

      const iframe = container.querySelector<HTMLIFrameElement>("iframe");
      if (iframe && iframe.offsetHeight > 0) {
        markReady();
        clearInterval(checkInterval);
        return;
      }

      if (window.hbspt?.forms && !initializedTargets.has(target)) {
        initializeForm();
      }
    }, 200);

    const timeout = setTimeout(() => clearInterval(checkInterval), 10000);

    return () => {
      clearInterval(checkInterval);
      clearTimeout(timeout);
    };
  }, [
    markReady,
    options.newForm,
    options.target,
    options.portalId,
    options.formId,
    options.region,
    options.cssClass,
    options.submitButtonClass,
    options.onFormReady,
  ]);

  return { isReady };
}
