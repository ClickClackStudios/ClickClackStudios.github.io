let targetTime, rewardTier;
const REWARD_COSTS = [60, 150, 300, 600, 900, 1320, 1800, 2700, 3600, 5400, 7200, 10800];
window.onload = function() {
	for (const b of document.getElementsByClassName("clock-btn")) {
    b.addEventListener("click", clockClick);
  }
  targetTime = Temporal.Instant.from("2026-12-11T13:00:00.000-05:00[America/New_York]");
  let secondsAdded = +window.localStorage.getItem("secondsAdded");
  if (secondsAdded > 0) {
    targetTime = targetTime.add(new Temporal.Duration(0,0,0,0,0,0,secondsAdded));
  } else {
    window.localStorage.setItem("secondsAdded", 0);
    secondsAdded = 0;
  }

  rewardTier = 0;
  while (rewardTier < REWARD_COSTS.length && secondsAdded >= REWARD_COSTS[rewardTier]) {
    for (const container of document.getElementsByClassName("click-rewards")) {
      container.childNodes[rewardTier].classList.remove("flat");
    }
    rewardTier += 1;
  }

  updateClock();
  setInterval(updateClock, 1000);
}

const oneSecond = new Temporal.Duration(0,0,0,0,0,0,1);
function clockClick() {
  let secondsAdded = +window.localStorage.getItem("secondsAdded");
  secondsAdded += 1;
  window.localStorage.setItem("secondsAdded", secondsAdded);
  targetTime = targetTime.add(oneSecond);
  updateClock();

  if (rewardTier < REWARD_COSTS.length && secondsAdded >= REWARD_COSTS[rewardTier]) {
    for (const container of document.getElementsByClassName("click-rewards")) {
      container.childNodes[rewardTier].classList.remove("flat");
    }
    rewardTier += 1;
  }
}

function updateClock() {
  let now = Temporal.Now.instant();
  let dt = now.until(targetTime);
  dt = dt.round({largestUnit:"hours", smallestUnit:"seconds"});
  let timestr = `${dt.sign<0?'-':''}${dt.hours}:${String(dt.minutes).padStart(2,'0')}:${String(dt.seconds).padStart(2,'0')}`;
  for (const c of document.getElementsByClassName("clock")) {
    c.childNodes[0].innerHTML = timestr;
  }
}