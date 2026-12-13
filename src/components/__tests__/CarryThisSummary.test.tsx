import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import CarryThisSummary from '../CarryThisSummary';

const base = {
  businessName: 'flour mill',
  placeText: 'Kolhapur, Maharashtra',
  budgetText: '₹25 lakh',
  districtText: 'Kolhapur',
  budgetWords: 'Budget',
};

describe('CarryThisSummary', () => {
  it('English page has the five parts and the safety rules', () => {
    const html = renderToStaticMarkup(<CarryThisSummary {...base} language="en" lang3="en" />);
    expect(html).toContain('Take this with you');
    expect(html).toContain('udyamregistration.gov.in');
    expect(html).toContain('Aadhaar card');
    expect(html).toContain('Never pay for');
    expect(html).toContain('before the bank sanctions your loan');
    expect(html).toContain('District Industries Centre');
    expect(html).toContain('Kolhapur');
    expect(html).toContain('₹25 lakh');
    expect(html).toContain('Send on WhatsApp');
  });

  it('Hindi page is written in Hindi and keeps the free-registration rule', () => {
    const html = renderToStaticMarkup(<CarryThisSummary {...base} language="hi" lang3="hi" />);
    expect(html).toContain('इसे अपने साथ ले जाएँ');
    expect(html).toContain('₹0');
    expect(html).toContain('कभी पैसे न दें');
    expect(html).toContain('व्हाट्सऐप');
  });

  it('Marathi page is written in Marathi', () => {
    const html = renderToStaticMarkup(<CarryThisSummary {...base} language="mr" lang3="mr" />);
    expect(html).toContain('हे सोबत घेऊन जा');
    expect(html).toContain('कधीही पैसे देऊ नका');
  });

  it('other languages fall back to English text until translation arrives, never blank', () => {
    const html = renderToStaticMarkup(<CarryThisSummary {...base} language="kn" lang3="en" />);
    expect(html).toContain('Take this with you');
    expect(html).toContain('Never pay for');
  });

  it('makes no promise of a subsidy amount or a phone number', () => {
    const html = renderToStaticMarkup(<CarryThisSummary {...base} language="en" lang3="en" />);
    expect(html).not.toMatch(/\b\d{10}\b/);
    expect(html.toLowerCase()).not.toContain('guaranteed');
  });
});
