const translations = {
  en: {
    language: "Language",
    currency: "Currency",
    campaignStart: "Campaign Start",
    campaignEnd: "Campaign End",
    totalRevenue: "Total Revenue",
    avgOrderValue: "Avg. Order Value",
    prospects: "Prospects",
    leads: "Leads",
    customers: "Customers",
    leadResponseRate: "Lead Response Rate",
    prospectResponseRate: "Prospect Response Rate",
    invalidInputs: "Enter a valid date range, order value, and response rates above zero.",
    people: "people",
    month: "Month",
    chartDescription: "Monthly projections for campaign prospects, leads, and customers."
  },
  bg: {
    language: "Език",
    currency: "Валута",
    campaignStart: "Начало на кампанията",
    campaignEnd: "Край на кампанията",
    totalRevenue: "Целеви оборот",
    avgOrderValue: "Средна стойност на поръчката",
    prospects: "Контакти",
    leads: "Потенциални клиенти",
    customers: "Клиенти",
    leadResponseRate: "Процент на отговор от потенциални клиенти",
    prospectResponseRate: "Процент на отговор от контакти",
    invalidInputs: "Въведете валиден период, стойност на поръчката и проценти на отговор над нулата.",
    people: "души",
    month: "Месец",
    chartDescription: "Месечна прогноза за контакти, потенциални клиенти и клиенти."
  }
};

const currencySymbols = {
  USD: "$",
  EUR: "€",
  GBP: "£"
};

const form = document.querySelector("#settings-form");
const languageInput = document.querySelector("#language");
const currencyInput = document.querySelector("#currency");
const startInput = document.querySelector("#campaign-start");
const endInput = document.querySelector("#campaign-end");
const revenueInput = document.querySelector("#revenue");
const orderValueInput = document.querySelector("#order-value");
const leadRateInput = document.querySelector("#lead-rate");
const prospectRateInput = document.querySelector("#prospect-rate");
const formError = document.querySelector("#form-error");
const chart = document.querySelector("#campaign-chart");
const svgNamespace = "http://www.w3.org/2000/svg";

function translatePage() {
  const language = translations[languageInput.value];
  document.documentElement.lang = languageInput.value;
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = language[element.dataset.i18n];
  });
  document.querySelector("#chart-description").textContent = language.chartDescription;
  formError.textContent = language.invalidInputs;
  updateCalculator();
}

function monthCount(start, end) {
  const startDate = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate < startDate) {
    return 0;
  }
  return Math.max(1, (endDate.getFullYear() - startDate.getFullYear()) * 12 + endDate.getMonth() - startDate.getMonth());
}

function addSvgElement(tag, attributes, parent = chart) {
  const element = document.createElementNS(svgNamespace, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, String(value));
  }
  parent.append(element);
  return element;
}

function renderChart(prospects, leads, customers, months, language) {
  const viewWidth = Math.max(320, Math.round(chart.getBoundingClientRect().width));
  chart.setAttribute("viewBox", `0 0 ${viewWidth} 278`);
  chart.replaceChildren();

  const title = addSvgElement("title", { id: "chart-title" });
  title.textContent = language.month === "Month" ? "Campaign funnel by month" : "Фуния на кампанията по месеци";
  const description = addSvgElement("desc", { id: "chart-description" });
  description.textContent = language.chartDescription;

  const left = 20;
  const top = 12;
  const plotWidth = viewWidth - 32;
  const plotHeight = 250;
  const maxValue = Math.max(10, Math.ceil(prospects / 25) * 25);
  const tickStep = maxValue >= 60 ? Math.max(10, Math.round(maxValue / 6 / 10) * 10) : Math.max(1, Math.round(maxValue / 6));
  const rows = Math.max(1, Math.min(12, months));
  const rowHeight = plotHeight / rows;
  const barHeight = Math.min(36, rowHeight - 3);

  for (let value = 0; value <= maxValue; value += tickStep) {
    const x = left + (plotWidth * value) / maxValue;
    addSvgElement("line", {
      x1: x,
      y1: top,
      x2: x,
      y2: top + plotHeight,
      class: "chart-grid"
    });
    const label = addSvgElement("text", {
      x,
      y: top + plotHeight + 11,
      "text-anchor": "middle",
      class: "chart-axis-label"
    });
    label.textContent = `${value} ${language.people}`;
  }

  for (let row = 0; row < rows; row += 1) {
    const fraction = (row + 1) / rows;
    const rowProspects = Math.ceil(prospects * fraction);
    const rowLeads = Math.ceil(leads * fraction);
    const rowCustomers = Math.ceil(customers * fraction);
    const y = top + row * rowHeight + (rowHeight - barHeight) / 2;
    const group = addSvgElement("g", {
      class: "chart-bar",
      tabindex: "0",
      role: "img",
      "aria-label": `${language.month} #${row + 1}: ${rowProspects} ${language.prospects.toLowerCase()}, ${rowLeads} ${language.leads.toLowerCase()}, ${rowCustomers} ${language.customers.toLowerCase()}`
    });
    const barTitle = addSvgElement("title", {}, group);
    barTitle.textContent = `${language.month} #${row + 1} · ${language.prospects}: ${rowProspects} · ${language.leads}: ${rowLeads} · ${language.customers}: ${rowCustomers}`;

    addSvgElement("rect", {
      x: left,
      y,
      width: (plotWidth * rowProspects) / maxValue,
      height: barHeight,
      class: "bar-prospects"
    }, group);
    addSvgElement("rect", {
      x: left,
      y,
      width: (plotWidth * rowLeads) / maxValue,
      height: barHeight,
      class: "bar-leads"
    }, group);
    addSvgElement("rect", {
      x: left,
      y,
      width: (plotWidth * rowCustomers) / maxValue,
      height: barHeight,
      class: "bar-customers"
    }, group);

    const monthLabel = addSvgElement("text", {
      x: left - 12,
      y: y + barHeight / 2 + 3,
      "text-anchor": "end",
      class: "chart-month-label"
    });
    monthLabel.textContent = String(row + 1);
  }

  const monthTitle = addSvgElement("text", {
    x: -5,
    y: top + plotHeight / 2,
    "text-anchor": "middle",
    class: "chart-axis-title",
    transform: `rotate(-90 -5 ${top + plotHeight / 2})`
  });
  monthTitle.textContent = language.month;
}

function updateCalculator() {
  const language = translations[languageInput.value];
  const currency = currencySymbols[currencyInput.value];
  document.querySelectorAll(".currency-symbol").forEach((element) => {
    element.textContent = currency;
  });

  const revenue = Number(revenueInput.value);
  const orderValue = Number(orderValueInput.value);
  const leadRate = Number(leadRateInput.value);
  const prospectRate = Number(prospectRateInput.value);
  const months = monthCount(startInput.value, endInput.value);
  const isValid = Number.isFinite(revenue) && revenue >= 0
    && Number.isFinite(orderValue) && orderValue > 0
    && leadRate > 0 && prospectRate > 0 && months > 0;

  formError.classList.toggle("is-visible", !isValid);
  if (!isValid) {
    renderChart(0, 0, 0, Math.max(1, months), language);
    return;
  }

  const customers = Math.ceil(revenue / orderValue);
  const leads = Math.ceil(customers * 100 / leadRate);
  const prospects = Math.ceil(leads * 100 / prospectRate);
  const rates = {
    prospects: 100,
    leads: prospects ? leads / prospects * 100 : 0,
    customers: prospects ? customers / prospects * 100 : 0
  };
  const totals = { prospects, leads, customers };

  Object.entries(totals).forEach(([name, value]) => {
    document.querySelector(`#${name}-value`).textContent = value.toLocaleString();
    document.querySelector(`#${name}-percent`).textContent = `${Number(rates[name].toFixed(2))}%`;
    document.querySelector(`#${name}-progress`).style.width = `${Math.min(100, rates[name])}%`;
  });

  [
    [leadRateInput, "#lead-rate-value"],
    [prospectRateInput, "#prospect-rate-value"]
  ].forEach(([input, outputSelector]) => {
    const rate = Number(input.value);
    const formattedRate = `${rate.toFixed(2)}%`;
    document.querySelector(outputSelector).textContent = formattedRate;
    input.setAttribute("aria-valuetext", formattedRate);
    const min = Number(input.min);
    const max = Number(input.max);
    input.style.setProperty("--slider-progress", `${((rate - min) / (max - min)) * 100}%`);
  });

  renderChart(prospects, leads, customers, months, language);
}

form.addEventListener("input", updateCalculator);
form.addEventListener("change", updateCalculator);
languageInput.addEventListener("change", translatePage);
currencyInput.addEventListener("change", updateCalculator);
leadRateInput.addEventListener("input", updateCalculator);
prospectRateInput.addEventListener("input", updateCalculator);
translatePage();
new ResizeObserver(updateCalculator).observe(chart);
