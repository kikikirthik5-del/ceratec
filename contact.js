// Hands the enquiry to WhatsApp. products.html links here with ?product=<name>.
const WHATSAPP = '919361116678';
const form = document.getElementById('cform');
const product = new URLSearchParams(location.search).get('product');
if (product) form.message.value = `${product.slice(0, 120)}: `;

form.onsubmit = e => {
  e.preventDefault();
  const text = `Enquiry from ${form.elements.name.value}\n${form.message.value}`;
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  document.getElementById('cdone').textContent = 'WhatsApp should now be open with your message. Press send there. If it did not open, call +91 93611 16678.';
};
