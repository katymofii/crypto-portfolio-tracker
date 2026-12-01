import "../styles/main.scss";

const savedTheme = localStorage.getItem("crypto-track-theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);

const darkModeToggle = document.getElementById("dark-mode");
if (darkModeToggle) {
  darkModeToggle.checked = savedTheme === "dark";
  darkModeToggle.addEventListener("change", () => {
    const nextTheme = darkModeToggle.checked ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", nextTheme);
    localStorage.setItem("crypto-track-theme", nextTheme);
  });
}
