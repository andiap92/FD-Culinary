const form = document.querySelector("#shippingForm");
const results = document.querySelector("#results");
const button = form.querySelector("button");
const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const params = new URLSearchParams(new FormData(form));
  results.setAttribute("aria-busy", "true");
  results.innerHTML = '<p class="status">Mengambil tarif dari JNE…</p>';
  button.disabled = true;
  try {
    const response = await fetch(`/api/jne/rates?${params}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Tarif tidak dapat dimuat.");
    results.innerHTML = `${data.notice ? `<p class="status">${escapeHtml(data.notice)}</p>` : ""}<h2>Layanan tersedia</h2><ul class="rate-list">${data.rates.map((rate) => {
      const rawPrice = rate.price;
      const price = typeof rawPrice === "number" || /^\d+$/.test(String(rawPrice)) ? rupiah.format(Number(rawPrice)) : escapeHtml(rawPrice);
      return `<li class="rate"><span><strong>${escapeHtml(rate.service)}</strong><small>${escapeHtml(rate.type)} · Estimasi ${escapeHtml(rate.etd || "tidak tersedia")}</small></span><strong>${price}</strong></li>`;
    }).join("")}</ul>`;
  } catch (error) {
    results.innerHTML = `<p class="status error">${error.message}</p>`;
  } finally {
    results.setAttribute("aria-busy", "false");
    button.disabled = false;
  }
});
