"use strict";

const explorer = document.querySelector("#metric-explorer");
const choice = document.querySelector("#metric-choice");
const insight = document.querySelector("#metric-insight");
const numberFormat = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });

const posts = [...document.querySelectorAll("#worked-metrics tbody tr")].map((row, index) => {
  const [reach, impressions, interactions, clicks] = [...row.querySelectorAll("td")]
    .map((cell) => Number(cell.textContent.replaceAll(",", "")));
  const suffix = String.fromCharCode(97 + index);
  return {
    name: row.querySelector("th").textContent.trim(),
    values: { reach, engagement: interactions / reach * 100, ctr: clicks / impressions * 100 },
    bar: document.querySelector("#metric-bar-" + suffix),
    output: document.querySelector("#metric-value-" + suffix)
  };
});

function showMetric() {
  const metric = choice.value;
  const values = posts.map((post) => post.values[metric]);
  const maximum = Math.max(...values);
  const leaders = posts.filter((post) => post.values[metric] === maximum).map((post) => post.name);
  const label = choice.selectedOptions[0].textContent.toLowerCase();
  insight.textContent = leaders.join(" and ") + (leaders.length === 1 ? " leads" : " are tied") + " on " + label + ".";
  posts.forEach((post, index) => {
    const value = values[index];
    const display = numberFormat.format(value) + (metric === "reach" ? "" : "%");
    post.bar.max = maximum;
    post.bar.value = value;
    post.output.textContent = "(" + display + ")";
  });
}

choice.addEventListener("change", showMetric);
showMetric();
explorer.hidden = false;
