import React, { useMemo } from "react";
import { buildScenarioResult, buildSensitivityTable } from "../lib/feasibilityModel";
import { formatLira, formatNumber } from "../lib/format";
import { useAppContext } from "../app/AppContext";
import SensitivityTable from "../components/SensitivityTable";
import DashboardLayout from "../components/DashboardLayout";

const BASE_VARIANT_ID = "current-situation";

// A variant is a set of changes to the saved plan. Every result on this page
// comes from the same 5-year model as the dashboard and reports.
export default function SimulationPage() {
  const {
    activeSimulationVariant,
    addSimulationVariant,
    copy,
    dashboardCompanyName,
    financialModel,
    financialSettingsForModel,
    goTo,
    hasFinancialSourceData,
    loadPlanningData,
    operationsWorkspaceForFinance,
    persistSimulationVariant,
    salesStrategy,
    simulationLoading,
    simulationStatus,
    simulationVariants,
    updateSimulationParameter,
    updateSimulationVariant,
  } = useAppContext();

  const variant = activeSimulationVariant || simulationVariants[0];
  const parameters = variant.parameters || {};
  const isBase = variant.id === BASE_VARIANT_ID;
  const variantName = (item) => (item.id === BASE_VARIANT_ID ? copy("Current plan", "Mevcut plan") : item.name);

  const levers = [
    {
      field: "demandChange",
      hint: copy("Units customers buy, on every channel", "Müşterilerin aldığı adet, tüm kanallarda"),
      label: copy("Sales volume", "Satış hacmi"),
      unit: "%",
    },
    {
      field: "priceChange",
      hint: copy("Selling price of every product", "Tüm ürünlerin satış fiyatı"),
      label: copy("Selling price", "Satış fiyatı"),
      unit: "%",
    },
    {
      field: "costChange",
      hint: copy("Materials, labour and energy per unit", "Birim başına malzeme, işçilik ve enerji"),
      label: copy("Unit production cost", "Birim üretim maliyeti"),
      unit: "%",
    },
    {
      field: "fixedCostChange",
      hint: copy("Rent and other recurring costs", "Kira ve diğer tekrarlayan giderler"),
      label: copy("Fixed costs", "Sabit giderler"),
      unit: "%",
    },
    {
      field: "capacityChange",
      hint: copy(
        "Production capacity, e.g. +100% for a second shift",
        "Üretim kapasitesi; örneğin ikinci vardiya için +%100",
      ),
      label: copy("Production capacity", "Üretim kapasitesi"),
      unit: "%",
    },
    {
      field: "marketingBudget",
      hint: copy("Added to planned campaigns every month", "Planlanan kampanyalara her ay eklenir"),
      label: copy("Extra marketing per month", "Aylık ek pazarlama"),
      unit: "₺",
    },
  ];

  const results = useMemo(() => {
    const run = (params) =>
      buildScenarioResult(
        financialModel,
        salesStrategy,
        financialSettingsForModel,
        operationsWorkspaceForFinance,
        params,
      );
    const base = run({});
    const byId = new Map(
      simulationVariants.map((item) => [item.id, item.id === BASE_VARIANT_ID ? base : run(item.parameters || {})]),
    );
    return { base, byId };
  }, [financialModel, financialSettingsForModel, operationsWorkspaceForFinance, salesStrategy, simulationVariants]);

  const sensitivityRows = useMemo(
    () =>
      buildSensitivityTable(financialModel, salesStrategy, financialSettingsForModel, operationsWorkspaceForFinance),
    [financialModel, financialSettingsForModel, operationsWorkspaceForFinance, salesStrategy],
  );

  const current = results.byId.get(variant.id) || results.base;
  const decisionLabels = {
    feasible: copy("Feasible", "Uygun"),
    risky: copy("Risky", "Riskli"),
    wait: copy("Wait", "Beklenmeli"),
  };
  const paybackText = (month) =>
    month ? `${formatNumber(month)} ${copy("mo", "ay")}` : copy("Over 5 years", "5 yıldan uzun");
  const signedLira = (value) => (Math.abs(value) < 0.5 ? "-" : `${value > 0 ? "+" : ""}${formatLira(value)}`);
  const changedLevers = levers.filter((lever) => Number(parameters[lever.field]) !== 0 && parameters[lever.field]);

  const comparisonRows = [
    {
      base: decisionLabels[results.base.decision],
      label: copy("Decision", "Karar"),
      variant: decisionLabels[current.decision],
    },
    {
      base: formatLira(results.base.netPresentValue),
      delta: signedLira(current.netPresentValue - results.base.netPresentValue),
      label: copy("Net present value", "Net bugünkü değer"),
      variant: formatLira(current.netPresentValue),
    },
    {
      base: formatLira(results.base.netIncome),
      delta: signedLira(current.netIncome - results.base.netIncome),
      label: copy("5-year net profit", "5 yıllık net kâr"),
      variant: formatLira(current.netIncome),
    },
    {
      base: formatLira(results.base.salesRevenue),
      delta: signedLira(current.salesRevenue - results.base.salesRevenue),
      label: copy("5-year revenue", "5 yıllık gelir"),
      variant: formatLira(current.salesRevenue),
    },
    {
      base: paybackText(results.base.paybackMonth),
      label: copy("Payback", "Geri dönüş"),
      variant: paybackText(current.paybackMonth),
    },
    {
      base: formatLira(results.base.lowestCashBalance),
      delta: signedLira(current.lowestCashBalance - results.base.lowestCashBalance),
      label: copy("Lowest cash", "En düşük nakit"),
      variant: formatLira(current.lowestCashBalance),
    },
  ];

  return (
    <DashboardLayout activePage={`simulation/${variant.id}`}>
      <section className="page simulation-workspace">
        <div className="page-header">
          <div>
            <span>
              {dashboardCompanyName} / {copy("Scenario Analysis", "Senaryo Analizi")}
            </span>
            <h1>{variantName(variant)}</h1>
            <p>
              {copy(
                "Try a change to the plan and see what it does to the decision. Every number here comes from the same 5-year model as the dashboard.",
                "Plana bir değişiklik deneyin ve karara etkisini görün. Buradaki her rakam, ana sayfadaki aynı 5 yıllık modelden gelir.",
              )}
            </p>
          </div>
          <div className="button-row">
            <button type="button" onClick={loadPlanningData} disabled={simulationLoading}>
              {copy("Refresh Data", "Verileri Yenile")}
            </button>
            <button type="button" onClick={addSimulationVariant}>
              {copy("New Variant", "Yeni Varyant")}
            </button>
            {!isBase && (
              <button
                type="button"
                className="primary"
                onClick={() => persistSimulationVariant(variant)}
                disabled={simulationLoading}
              >
                {simulationLoading ? copy("Saving...", "Kaydediliyor...") : copy("Save Variant", "Varyantı Kaydet")}
              </button>
            )}
          </div>
        </div>

        {simulationStatus && <p className="status-message">{simulationStatus}</p>}

        <div
          className="segmented tab-row"
          role="tablist"
          aria-label={copy("Simulation variants", "Simülasyon varyantları")}
        >
          {simulationVariants.map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={variant.id === item.id}
              className={variant.id === item.id ? "active" : ""}
              onClick={() => goTo(item.path)}
              key={item.id}
            >
              {variantName(item) || item.label}
            </button>
          ))}
        </div>

        {!hasFinancialSourceData && (
          <p className="status-message">
            {copy(
              "Save a process plan, a sales channel and the financial assumptions first; until then the scenarios have nothing to change.",
              "Önce bir süreç planı, bir satış kanalı ve finansal varsayımları kaydedin; o zamana kadar senaryoların değiştireceği bir plan yok.",
            )}
          </p>
        )}

        <div className="simulation-layout">
          <aside className="card">
            <div className="card-header">
              <div>
                <span>{copy("Changes to the plan", "Plandaki değişiklikler")}</span>
                <h2>
                  {isBase
                    ? copy("Your saved plan", "Kayıtlı planınız")
                    : copy("What to try", "Ne denemek istiyorsunuz?")}
                </h2>
                <p>
                  {isBase
                    ? copy(
                        "This is the plan as entered in Operations, Sales and Finance. Create a new variant to try changes without touching it.",
                        "Bu, Operasyon, Satış ve Finans'ta girdiğiniz plandır. Ona dokunmadan değişiklik denemek için yeni bir varyant oluşturun.",
                      )
                    : copy(
                        "Enter a change as a percentage: -10 means 10% less. Leave a field empty to keep the plan's value.",
                        "Değişikliği yüzde olarak girin: -10, %10 daha az demektir. Plandaki değeri korumak için alanı boş bırakın.",
                      )}
                </p>
              </div>
            </div>
            {!isBase && (
              <label>
                <span>{copy("Variant name", "Varyant adı")}</span>
                <input
                  value={variant.name}
                  onChange={(event) => updateSimulationVariant(variant.id, "name", event.target.value)}
                />
              </label>
            )}
            <fieldset className="parameter-group" disabled={isBase}>
              {levers.map((lever) => (
                <label key={lever.field}>
                  <span>
                    {lever.label} ({lever.unit})
                  </span>
                  <input
                    type="number"
                    step={lever.unit === "₺" ? 1000 : 1}
                    min={lever.unit === "₺" ? 0 : -100}
                    placeholder="0"
                    value={isBase ? "" : (parameters[lever.field] ?? "")}
                    onChange={(event) => updateSimulationParameter(variant.id, lever.field, event.target.value)}
                  />
                  <small>{lever.hint}</small>
                </label>
              ))}
            </fieldset>
          </aside>

          <div className="stack">
            <article className="card">
              <div className="card-header">
                <div>
                  <span>{copy("Result", "Sonuç")}</span>
                  <h2>
                    <span className={`badge badge-${current.decision}`}>{decisionLabels[current.decision]}</span>{" "}
                    {isBase
                      ? copy("Decision for the saved plan", "Kayıtlı plan için karar")
                      : changedLevers.length
                        ? copy("Decision with these changes", "Bu değişikliklerle karar")
                        : copy("No changes yet: same as the plan", "Henüz değişiklik yok: plan ile aynı")}
                  </h2>
                </div>
              </div>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>{copy("Measure", "Ölçü")}</th>
                      <th className="is-num">{copy("Current plan", "Mevcut plan")}</th>
                      {!isBase && <th className="is-num">{variantName(variant)}</th>}
                      {!isBase && <th className="is-num">{copy("Difference", "Fark")}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {comparisonRows.map((row) => (
                      <tr key={row.label}>
                        <th scope="row">{row.label}</th>
                        <td className="is-num">{row.base}</td>
                        {!isBase && <td className="is-num">{row.variant}</td>}
                        {!isBase && <td className="is-num">{row.delta || "-"}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="card">
              <div className="card-header">
                <div>
                  <span>{copy("Cash over 5 years", "5 yılda nakit")}</span>
                  <h2>{copy("Cash balance month by month", "Aylık nakit bakiyesi")}</h2>
                  <p>
                    {copy(
                      "Below the zero line the business needs more money than it has.",
                      "Sıfır çizgisinin altında işletme elindekinden fazla paraya ihtiyaç duyar.",
                    )}
                  </p>
                </div>
              </div>
              <CashChart
                base={results.base.cashSeries}
                variant={isBase ? null : current.cashSeries}
                labels={{
                  base: copy("Current plan", "Mevcut plan"),
                  variant: variantName(variant),
                  month: copy("Month", "Ay"),
                }}
              />
            </article>
          </div>
        </div>

        <article className="card">
          <div className="card-header">
            <div>
              <span>{copy("Scenario comparison", "Senaryo karşılaştırma")}</span>
              <h2>{copy("All saved variants side by side", "Kayıtlı tüm varyantlar yan yana")}</h2>
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{copy("Variant", "Varyant")}</th>
                  <th>{copy("Changes", "Değişiklikler")}</th>
                  <th className="is-num">{copy("Net present value", "Net bugünkü değer")}</th>
                  <th className="is-num">{copy("5-year net profit", "5 yıllık net kâr")}</th>
                  <th className="is-num">{copy("Payback", "Geri dönüş")}</th>
                  <th className="is-num">{copy("Lowest cash", "En düşük nakit")}</th>
                  <th>{copy("Decision", "Karar")}</th>
                </tr>
              </thead>
              <tbody>
                {simulationVariants.map((item) => {
                  const result = results.byId.get(item.id) || results.base;
                  const changes = levers
                    .filter((lever) => Number(item.parameters?.[lever.field]))
                    .map((lever) => {
                      const value = Number(item.parameters[lever.field]);
                      return lever.unit === "₺"
                        ? `${lever.label} +${formatLira(value)}`
                        : `${lever.label} ${value > 0 ? "+" : "−"}%${formatNumber(Math.abs(value))}`;
                    });
                  return (
                    <tr className={item.id === variant.id ? "is-emphasis" : undefined} key={item.id}>
                      <th scope="row">{variantName(item)}</th>
                      <td>{item.id === BASE_VARIANT_ID ? "-" : changes.join(", ") || copy("None", "Yok")}</td>
                      <td className="is-num">{formatLira(result.netPresentValue)}</td>
                      <td className="is-num">{formatLira(result.netIncome)}</td>
                      <td className="is-num">{paybackText(result.paybackMonth)}</td>
                      <td className="is-num">{formatLira(result.lowestCashBalance)}</td>
                      <td>
                        <span className={`badge badge-${result.decision}`}>{decisionLabels[result.decision]}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>

        {hasFinancialSourceData && (
          <article className="card">
            <div className="card-header">
              <div>
                <span>{copy("Sensitivity", "Duyarlılık")}</span>
                <h2>{copy("What if one assumption is wrong?", "Bir varsayım tutmazsa ne olur?")}</h2>
                <p>
                  {copy(
                    "Each row moves one assumption and keeps everything else as planned.",
                    "Her satır tek bir varsayımı değiştirir, geri kalan her şeyi plandaki gibi tutar.",
                  )}
                </p>
              </div>
            </div>
            <div className="table-scroll">
              <SensitivityTable rows={sensitivityRows} className="data-table sensitivity-table" />
            </div>
          </article>
        )}
      </section>
    </DashboardLayout>
  );
}

// Month-end cash for the plan and, when given, a variant.
function CashChart({ base = [], variant = null, labels }) {
  const series = [base, ...(variant ? [variant] : [])];
  const values = series.flat();
  if (!values.length) return null;

  const width = 640;
  const height = 240;
  const pad = { bottom: 28, left: 12, right: 12, top: 12 };
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const span = max - min || 1;
  const months = Math.max(...series.map((item) => item.length));
  const x = (index) => pad.left + (index / Math.max(1, months - 1)) * (width - pad.left - pad.right);
  const y = (value) => pad.top + ((max - value) / span) * (height - pad.top - pad.bottom);
  const path = (points) => points.map((value, index) => `${index ? "L" : "M"}${x(index)} ${y(value)}`).join(" ");

  return (
    <figure className="cash-chart">
      <svg className="sim-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={labels.base}>
        <line className="cash-zero" x1={pad.left} x2={width - pad.right} y1={y(0)} y2={y(0)} />
        {[12, 24, 36, 48].map((month) => (
          <g key={month}>
            <line className="cash-grid" x1={x(month)} x2={x(month)} y1={pad.top} y2={height - pad.bottom} />
            <text className="cash-tick" x={x(month)} y={height - 8} textAnchor="middle">
              {labels.month} {month}
            </text>
          </g>
        ))}
        <path className="cash-line is-base" d={path(base)} />
        {variant && <path className="cash-line is-variant" d={path(variant)} />}
      </svg>
      <figcaption className="cash-legend">
        <span className="is-base">{labels.base}</span>
        {variant && <span className="is-variant">{labels.variant}</span>}
      </figcaption>
    </figure>
  );
}
