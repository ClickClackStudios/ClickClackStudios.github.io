let pageNum, nextAvailable;

window.onload = function() {
  pageNum = 1;
  nextAvailable = false;

  let page = document.getElementById("page"+pageNum);
  page.classList.remove("hidden");
  setTimeout(function(){unfreezeSubtree(page);}, 20);  // display none fix

  for (const btn of document.getElementsByClassName("next-btn")) {
    btn.addEventListener("click", nextPage);
  }

  setTimeout(revealNextButton, 3000);
}

function nextPage() {
  if (!nextAvailable) { return; }

  if (pageNum === 7) {
    window.location.href = "/archives/2026-12-04";
    return;
  }

  nextAvailable = false;
  document.getElementById("page"+pageNum).classList.add("hidden");
  pageNum += 1;
  let newPage = document.getElementById("page"+pageNum);
  newPage.classList.remove("hidden");
  setTimeout(function(){unfreezeSubtree(newPage);}, 20);  // display none fix
  setTimeout(revealNextButton, pageNum === 7 ? 6000 : 3000);
}

function unfreezeSubtree(root) {
  root.classList.remove("num-zero");
  root.classList.remove("width-zero");
  for (let i = 0; i < root.children.length; ++i) {
    unfreezeSubtree(root.children[i]);
  }
}

function revealNextButton() {
  nextAvailable = true;
  let page = document.getElementById("page"+pageNum);
  for (const btn of page.getElementsByClassName("next-btn")) {
    btn.classList.remove("trans");
    if (pageNum === 7) {
      btn.innerHTML = "Home";
    }
  }
}