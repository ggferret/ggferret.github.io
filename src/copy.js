// "Copy text" button on each writing page.
const btn = document.getElementById("cp");
const msg = document.getElementById("msg");
if (btn) btn.addEventListener("click", async () => {
  const title = document.querySelector(".reading h1").innerText;
  const paras = [...document.querySelectorAll(".body p")].map(p => p.innerText);
  try {
    await navigator.clipboard.writeText([title, ...paras].join("\n\n"));
    msg.textContent = "Copied.";
  } catch {
    msg.textContent = "Couldn’t copy here. Select the text instead.";
  }
});
