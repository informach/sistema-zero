export const styles = `* {
  box-sizing: border-box;
}
#surface {
  margin: 0;
  color: #182951;
  background: #f1f5fc;
  font:
    16px / 1.42 "Trebuchet MS",
    Arial,
    sans-serif;
}
button,
input,
select {
  font: inherit;
  color: inherit;
}
button,
select {
  cursor: pointer;
  background: white;
  border: 1.5px solid #c7d3e8;
  border-radius: 13px;
  min-height: 44px;
  padding: 9px 15px;
  font-weight: 700;
  box-shadow: 0 3px #dde5f3;
  transition: border-color 0.15s;
}
/* O próximo passo pode trocar a altura do painel. Mantenha o alvo sob o ponteiro. */
button:hover {
  border-color: #5263dd;
}
button:active {
  filter: brightness(0.94);
}
button:focus-visible,
input:focus-visible {
  outline: 3px solid #ef8e21;
}
header {
  background: #182754;
  color: white;
}
nav,
main {
  width: min(1020px, 94%);
  margin: auto;
}
nav,
footer {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
nav {
  justify-content: space-between;
}
nav {
  height: 76px;
}
nav button {
  color: white;
  background: #2b3c6c;
  border: 1px solid #55638b;
  box-shadow: none;
}
main {
  padding: 24px 0;
}
h1,
h2,
p {
  margin: 0;
}
h1 {
  font-size: clamp(24px, 3vw, 33px);
  letter-spacing: -1.2px;
  margin-top: 3px;
}
progress {
  appearance: none;
  display: block;
  width: 100%;
  height: 8px;
  margin-top: 8px;
  border: 0;
}
progress::-webkit-progress-bar {
  background: #dbe3f2;
  border-radius: 9px;
}
progress::-webkit-progress-value {
  background: #5260e0;
  border-radius: 9px;
}
article,
dialog {
  background: white;
  border: 1px solid #dae2ef;
  border-radius: 25px;
  box-shadow: 0 7px 0 #e1e8f4;
  padding: 24px;
  margin: 18px 0;
}
h2 {
  font-size: clamp(19px, 2.3vw, 24px);
  line-height: 1.32;
  letter-spacing: -0.45px;
  flex: 1;
  min-width: 210px;
}
.on,
.primary {
  background: #4654d9;
  color: white;
  border-color: #4654d9;
  box-shadow: 0 3px #303aac;
}
footer {
  margin-top: 21px;
  justify-content: space-between;
}
.primary {
  padding: 12px 26px;
}
input {
  width: 120px;
  border: 2px solid #adbcda;
  border-radius: 12px;
  padding: 8px;
  text-align: center;
  font-weight: bold;
  font-size: 20px;
}
dialog {
  margin: auto;
  width: min(710px, 95vw);
  color: inherit;
  max-height: 88dvh;
}
dialog::backdrop {
  background: #10204788;
}
details {
  margin: 10px 0;
  border: 1px solid #d4dfed;
  padding: 12px;
  border-radius: 12px;
}
summary {
  cursor: pointer;
  font-weight: bold;
}
details button {
  display: block;
  margin: 9px 0;
  width: 100%;
  text-align: left;
  font-size: 14px;
}
a {
  color: #414dc4;
}
label {
  font-weight: bold;
}
button:disabled {
  opacity: 0.55;
  cursor: default;
}
#tools svg,
nav button svg {
  vertical-align: middle;
  margin-right: 6px;
}
@media (max-width: 660px) {
  nav {
    height: 66px;
  }
  main {
    padding: 16px 0;
  }
  article {
    padding: 14px;
    margin: 12px 0;
  }
  footer {
    gap: 10px;
  }
  footer .primary {
    flex: auto;
  }
  button {
    padding: 8px 10px;
  }
  #tools button {
    font-size: 13px;
  }
  #titleRow {
    gap: 6px;
  }
}
:host {
  --berry: #a51957;
  --dark: #730d39;
  --edge: #ec9cbd;
  --shadow: #e19ebd;
  --paper: #fff6fa;
  --yellow: #ffc02e;
  --ink: #0f1a33;
}
#surface {
  background: #f9e0eb;
  color: var(--ink);
  font:
    800 17px / 1.28 var(--font-nunito, Nunito),
    sans-serif;
}
main {
  width: min(1180px, 96%);
  padding: 18px 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: min(100dvh, 880px);
  justify-content: center;
}
.top,
#progress,
.bottom,
.talk,
.stars {
  display: flex;
  align-items: center;
  gap: 11px;
}
h1,
h2,
.primary,
summary {
  font-family: var(--font-baloo, "Baloo 2"), sans-serif;
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: 0;
}
h1 {
  color: #660a30;
  font-size: clamp(19px, 2.15vw, 26px);
  flex: 1;
}
h2 {
  font-size: clamp(23px, 2.4vw, 29px);
  min-width: 0;
  flex: none;
}
button,
select {
  border-radius: 16px;
  min-height: 52px;
  border: 2px solid var(--edge);
  box-shadow: 0 4px var(--shadow);
  background: white;
  color: var(--dark);
  font-weight: 1000;
  padding: 9px 16px;
}
button:hover {
  border-color: var(--berry);
}
.primary,
.on {
  background: var(--berry);
  color: white;
  box-shadow: 0 5px var(--dark);
  border-color: var(--berry);
}
.stars {
  background: white;
  border: 2px solid var(--edge);
  padding: 6px 9px;
  border-radius: 20px;
  gap: 6px;
}
.stars button {
  min-height: 0;
  width: 36px;
  height: 36px;
  padding: 0;
  font-size: 21px;
  border-radius: 50%;
  box-shadow: none;
  border: 2px solid transparent;
  background: #eef2f8;
  color: #c6d0e0;
}
.stars button.won,
.stars button.current {
  background: #fff4c2;
  color: #eda315;
}
.stars button.current {
  border-color: var(--berry);
}
.top > button {
  background: #fff;
  color: var(--ink);
  border: 0;
  display: flex;
  gap: 7px;
  align-items: center;
  justify-content: center;
}
.top > button:first-child {
  width: 52px;
  padding: 0;
}
.top > button:last-child {
  background: var(--yellow);
  box-shadow: 0 5px #bf8200;
  color: var(--ink);
  border-color: var(--yellow);
}
article {
  margin: 0;
  background: var(--paper);
  box-shadow: 0 7px var(--shadow);
  border: 2px solid var(--edge);
  border-radius: 28px;
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 28px;
  padding: 24px;
  min-height: clamp(400px, 60vh, 590px);
  align-items: stretch;
}
.side {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 0;
  justify-content: center;
}
input {
  border-color: var(--edge);
  color: var(--berry);
  font-size: 27px;
  flex: auto;
  max-width: 175px;
  font-weight: 1000;
}
.bottom {
  justify-content: space-between;
  margin-top: 5px;
  padding: 0 3px;
}
.talk {
  flex: 1;
  max-width: 780px;
}
.talk img {
  width: 95px;
  height: 95px;
  object-fit: contain;
}
#speech {
  background: white;
  box-shadow: 0 4px #b7c8dc;
  border: 2px solid #d2deec;
  position: relative;
  border-radius: 21px;
  padding: 12px 20px;
  font-weight: 900;
  white-space: pre-line;
  margin-left: 8px;
}
#speech:before {
  content: "";
  position: absolute;
  top: calc(50% - 10px);
  left: -12px;
  width: 19px;
  height: 19px;
  background: white;
  transform: rotate(45deg);
  border: solid #d2deec;
  border-width: 0 0 2px 2px;
}
.primary {
  font-size: 26px;
  min-height: 65px;
  padding: 10px 24px;
  border-radius: 21px;
  white-space: nowrap;
}
.primary:before {
  content: "✓";
  display: inline-grid;
  place-items: center;
  width: 37px;
  height: 37px;
  border-radius: 12px;
  background: white;
  color: var(--berry);
  margin-right: 10px;
  font:
    1000 23px var(--font-nunito, Nunito),
    sans-serif;
}
#feedback {
  padding: 0;
  background: none;
  margin: 0;
}
#total {
  color: var(--dark);
  font-weight: 900;
}
#library {
  box-shadow: 0 6px var(--shadow);
}
#library .on {
  color: white;
}
#library button {
  min-height: 42px;
}
#library summary {
  font-size: 20px;
  color: var(--dark);
}
@media (max-width: 960px) {
  #surface {
    font-size: 15px;
  }
  article {
    padding: 17px;
    gap: 18px;
    grid-template-columns: 1.22fr 1fr;
  }
  .top,
  #progress {
    gap: 7px;
  }
  .top > button {
    min-height: 46px;
    padding: 7px 11px;
  }
  .stars button {
    width: 30px;
    height: 30px;
    font-size: 18px;
  }
  .talk img {
    width: 75px;
    height: 75px;
  }
  .primary {
    font-size: 22px;
    padding: 9px 15px;
  }
  .side {
    gap: 14px;
  }
}
@media (max-width: 740px) {
  main {
    width: 95%;
    padding: 12px 0;
  }
  .top {
    flex-wrap: wrap;
  }
  .top > button:first-child {
    width: 42px;
  }
  .top > button {
    font-size: 14px;
  }
  .stars {
    gap: 3px;
    padding: 4px;
  }
  .stars button {
    width: 26px;
    height: 26px;
    font-size: 16px;
  }
  h1 {
    order: 5;
    flex: 1 0 100%;
    margin-top: 6px;
    font-size: 23px;
  }
  #progress {
    margin-right: auto;
  }
  article {
    grid-template-columns: 100%;
    gap: 15px;
    padding: 15px;
    border-radius: 22px;
  }
  .side {
    display: contents;
  }
  h2 {
    grid-row: 1;
    font-size: 21px;
  }
  .bottom {
    flex-wrap: wrap;
    gap: 9px;
  }
  .talk {
    flex-basis: 100%;
    gap: 0;
  }
  .talk img {
    width: 60px;
    height: 64px;
  }
  .primary {
    width: 100%;
    min-height: 50px;
  }
  .primary:before {
    width: 30px;
    height: 30px;
  }
  #speech {
    padding: 10px 13px;
    font-size: 14px;
  }
  input {
    padding: 4px;
  }
}
@media (max-width: 410px) {
  .top > button {
    padding: 6px 8px;
    gap: 3px;
  }
  .top,
  #progress {
    gap: 5px;
  }
  .top > button:first-child {
    width: 35px;
  }
  .stars button {
    width: 24px;
    height: 24px;
  }
  .top > button svg {
    width: 16px;
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
  }
}

[hidden] {
  display: none !important;
}
[data-theme="0"] {
  --berry: #1b5cf3;
  --dark: #0a2a7a;
  --edge: #a9c4ff;
  --shadow: #a9bfe9;
  --paper: #f5f8ff;
  --ground: #dde7fb;
}
[data-theme="1"] {
  --berry: #0b7a54;
  --dark: #06472f;
  --edge: #9cd1b5;
  --shadow: #9fcbb6;
  --paper: #f4fcf7;
  --ground: #d9efe4;
}
[data-theme="2"] {
  --berry: #6637ca;
  --dark: #402184;
  --edge: #c1adee;
  --shadow: #b9a9e5;
  --paper: #faf7ff;
  --ground: #e6e0f8;
}
[data-theme="3"] {
  --berry: #b5470a;
  --dark: #702900;
  --edge: #edbb99;
  --shadow: #e4af92;
  --paper: #fff9f4;
  --ground: #fbe6d8;
}
[data-theme="4"] {
  --ground: #f7deea;
}

#surface {
  height: 100%;
  overflow: hidden;
}
#surface {
  display: flex;
  background: var(--ground);
  font-family: var(--font-nunito, Nunito), sans-serif;
  color: #0f1a33;
}
button {
  touch-action: manipulation;
}

.top svg,
.bottom svg,
#readagain svg {
  width: 23px;
  height: 23px;
  fill: none;
  stroke: currentColor;
  stroke-linejoin: round;
  stroke-linecap: round;
  stroke-width: 2.3;
}

#play {
  isolation: isolate;
  position: relative;
  overflow: hidden;
  flex: 1 1 auto;
  width: auto;
  min-width: 0;
  max-width: none;
  height: 100dvh;
  min-height: 0;
  display: grid;
  grid-template-rows: auto auto minmax(0, 1fr) auto;
  gap: 16px;
  padding: 20px 24px 24px;
  margin: 0;
  background: var(--ground);
}
main:before,
main:after {
  content: "";
  z-index: -1;
  background: var(--edge);
  opacity: 0.45;
  border-radius: 50%;
  width: 220px;
  height: 220px;
  position: absolute;
  left: -95px;
  top: 4%;
}
main:after {
  width: 380px;
  height: 380px;
  inset: auto -155px -162px auto;
}
.top {
  gap: 14px;
  flex-wrap: nowrap;
}
.top > button {
  height: 58px;
  min-height: 0;
  padding: 0 16px;
  border-radius: 18px;
  color: #172541;
  flex: none;
}
#back {
  width: 58px;
  font:
    900 36px var(--font-nunito, Nunito),
    sans-serif;
}
.identity {
  background: var(--berry);
  box-shadow: 0 5px var(--dark);
  border-radius: 20px;
  display: flex;
  align-items: center;
  gap: 13px;
  padding: 7px 20px 7px 8px;
  max-width: 43%;
}
#no {
  background: white;
  border-radius: 14px;
  min-width: 48px;
  height: 48px;
  color: var(--berry);
  display: grid;
  place-items: center;
  font:
    800 27px var(--font-baloo, "Baloo 2"),
    sans-serif;
}
.identity h1 {
  color: white;
  font-size: clamp(19px, 1.75vw, 27px);
  margin: 0;
  line-height: 1.08;
}
#progress {
  flex: 1;
  justify-content: center;
}
.stars {
  padding: 0;
  border: 0;
  gap: 0;
  background: none;
}
.stars button {
  height: 53px;
  width: 53px;
  background: white;
  border: none;
  box-shadow: 0 5px var(--edge);
  color: #cbd5e1;
  display: grid;
  place-items: center;
}
.stars button.current {
  outline: 4px solid #ffc02e;
  background: white;
  box-shadow: 0 7px #b98100;
  color: #cbd5e1;
}
.stars button.won {
  background: white;
  color: #b98100;
}
.stars button.won svg {
  fill: #ffc02e;
}
.stars svg {
  height: 36px;
  width: 36px;
  stroke-width: 1.6;
}
.stars i {
  background: var(--edge);
  width: clamp(13px, 2vw, 32px);
  height: 7px;
}
#audio {
  background: #ffc02e;
  font-size: 18px;
  box-shadow: 0 5px #b98100;
}
.talk {
  display: flex;
  max-width: none;
  width: 100%;
  gap: 8px;
  flex-wrap: nowrap;
}
.talk > button {
  background: none;
  border: 0;
  box-shadow: none;
  padding: 0;
}
.talk img {
  width: 93px;
  height: 93px;
  display: block;
}
#speech {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  min-height: 76px;
  background: white;
  border: 3px solid #b6e4fb;
  box-shadow: none;
  font:
    800 clamp(20px, 1.8vw, 27px) / 1.17 var(--font-baloo, "Baloo 2"),
    sans-serif;
  border-radius: 23px;
}
#speech:before {
  border-color: #b6e4fb;
}
#readagain {
  background: #ffc02e;
  box-shadow: 0 3px #b98100;
  color: #132143;
  border: 0;
  display: grid;
  place-items: center;
  padding: 0;
  flex: none;
  width: 44px;
  height: 44px;
  min-height: 0;
  border-radius: 50%;
  margin-left: auto;
}
article {
  min-height: 0;
  margin: 0;
  padding: 17px 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  box-shadow:
    0 0 0 3px var(--edge),
    0 8px 0 3px var(--berry);
  border: 0;
  border-radius: 32px;
  overflow: hidden;
}
#inside {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  align-items: center;
  gap: 24px;
  flex: none;
}
.side {
  display: flex;
  gap: 18px;
  flex-direction: column;
  align-items: stretch;
  justify-content: center;
}
.bottom {
  justify-content: center;
  margin: 10px 0 0;
  gap: 16px;
  flex-wrap: nowrap;
}
.bottom button {
  display: grid;
  place-items: center;
  height: 64px;
  width: 68px;
  border: 0;
  border-radius: 20px;
  padding: 0;
  min-height: 0;
}
.bottom svg {
  height: 32px;
  width: 32px;
}
#bulb {
  background: #ffc02e;
  color: #172541;
  box-shadow: 0 5px #b98100;
}
#retry {
  background: #c8246f;
  color: white;
  box-shadow: 0 5px #8e1650;
}
#check {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  max-width: 370px;
  font:
    800 27px var(--font-baloo, "Baloo 2"),
    sans-serif;
}
#check:before {
  background: none;
  color: white;
  font-size: 30px;
  width: auto;
}
#library button {
  margin: 5px;
}
#library > button {
  display: block;
  width: 96%;
  text-align: left;
}
#library h2 {
  font-family: var(--font-baloo, "Baloo 2"), sans-serif;
}
#library p {
  margin: 12px 0;
}
#library a {
  display: inline-block;
  margin: 10px;
}
@media (max-height: 800px) {
  #play {
    padding-top: 13px;
    padding-bottom: 17px;
    gap: 11px;
  }
  .top > button {
    height: 52px;
  }
  .identity {
    padding: 5px 14px 5px 6px;
  }
  #no {
    min-width: 43px;
    height: 43px;
  }
  .stars button {
    width: 46px;
    height: 46px;
  }
  .talk img {
    height: 68px;
    width: 68px;
  }
  #speech {
    min-height: 60px;
    padding: 8px 14px;
    font-size: 21px;
  }
  .bottom button {
    height: 55px;
  }
  article {
    padding: 12px 18px;
  }
}
@media (max-width: 1199px) {
  .identity {
    max-width: 38%;
  }
  .top {
    gap: 9px;
  }
  #audio span {
    display: none;
  }
  #inside {
    gap: 16px;
  }
  .stars button {
    height: 44px;
    width: 44px;
  }
  .stars i {
    width: 15px;
  }
  #play {
    padding-inline: 17px;
  }
  .top > button {
    width: 48px;
    padding: 0;
  }
  #back {
    width: 48px;
  }
  .stars svg {
    height: 29px;
    width: 29px;
  }
}
@media (max-width: 1023px) {
  #play {
    padding-inline: 17px;
  }
  .identity {
    max-width: 45%;
  }
}
@media (max-width: 740px) {
  #play {
    padding: 12px 13px 17px;
    gap: 12px;
  }
  .top {
    justify-content: space-between;
    gap: 6px;
  }
  #adultButton {
    display: none;
  }
  #progress {
    margin: 0;
  }
  .stars i {
    width: 15px;
  }
  .stars button {
    width: 44px;
    height: 44px;
  }
  .top > button,
  #back {
    height: 47px;
    width: 47px;
    min-width: 0;
  }
  .top button svg {
    display: block;
  }
  .talk img {
    height: 54px;
    width: 54px;
  }
  .talk {
    gap: 3px;
  }
  #speech {
    font-size: 18px;
    min-height: 64px;
    padding: 10px;
    gap: 6px;
    margin-left: 8px;
    border-radius: 18px;
  }
  #readagain {
    display: none;
  }
  article {
    border-radius: 23px;
    padding: 12px 13px;
  }
  #inside {
    display: flex;
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
  .side {
    gap: 11px;
    text-align: center;
  }
  .side h2 {
    font-size: 20px;
  }
  .bottom {
    gap: 9px;
    margin-top: 6px;
  }
  .bottom button {
    height: 54px;
    width: 54px;
    border-radius: 16px;
  }
  #check {
    font-size: 21px;
    line-height: 1.04;
  }
  #check:before {
    font-size: 23px;
  }
  .bottom svg {
    width: 26px;
    height: 26px;
  }
}
@media (max-height: 540px) {
  #play {
    gap: 7px;
    padding: 6px 12px 12px;
  }
  .talk img {
    height: 40px;
    width: 40px;
  }
  #speech {
    font-size: 16px;
    padding: 4px 10px;
    min-height: 40px;
  }
  #inside {
    display: grid;
    grid-template-columns: 1.3fr 1fr;
  }
  #readagain {
    display: none;
  }
  .bottom button,
  .top > button,
  #back {
    height: 39px;
    width: 44px;
  }
  .stars button {
    height: 32px;
    width: 32px;
  }
  #no {
    height: 30px;
    min-width: 30px;
    font-size: 18px;
  }
  .bottom {
    margin-top: 7px;
  }
}
#library a {
  color: var(--berry);
}
@media (max-height: 710px) and (max-width: 740px) {
  #play {
    gap: 9px;
  }
  #speech {
    font-size: 16px;
  }
  #inside {
    gap: 8px;
  }
  .side {
    gap: 7px;
  }
}
#library .on {
  background: var(--berry);
  color: white;
}
.top #back {
  display: grid;
  place-items: center;
  flex: none;
  width: 56px;
  height: 56px;
  padding: 0;
  border: none;
  border-radius: 1.1rem;
  background: #fff;
  color: #0f1a33;
  box-shadow: 0 5px 0 var(--edge);
}
.top #back svg {
  display: block;
  width: 28px;
  height: 28px;
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
@media (min-width: 640px) {
  .top #back {
    border-radius: 1.4rem;
  }
  .top #back svg {
    width: 32px;
    height: 32px;
  }
}
@media (min-width: 640px) and (min-height: 801px) {
  .top #back {
    width: 68px;
    height: 68px;
  }
  .identity {
    min-height: 68px;
  }
}
@media (max-width: 639px) {
  .top #audio {
    width: 56px;
    height: 56px;
  }
}
.identity .labels {
  display: grid;
  gap: 3px;
  min-width: 0;
}
.libraryName {
  color: white;
  font:
    900 14px / 1.2 var(--font-nunito, Nunito),
    sans-serif;
  letter-spacing: 0.2px;
}
@media (max-width: 900px) {
  .libraryName {
    font-size: 12px;
  }
  .identity {
    gap: 8px;
    padding-right: 12px;
  }
}
@media (max-width: 740px) {
  .top {
    flex-wrap: wrap;
    row-gap: 10px;
  }
  .identity {
    order: 4;
    max-width: none;
    width: 100%;
    min-height: 0;
    gap: 9px;
    padding: 0;
    background: none;
    box-shadow: none;
    justify-content: center;
  }
  .identity .labels {
    gap: 2px;
  }
  .identity h1 {
    color: var(--dark);
    font-size: 19px;
  }
  .identity #no {
    background: var(--berry);
    color: white;
    height: 38px;
    min-width: 38px;
    border-radius: 12px;
    font-size: 21px;
    box-shadow: 0 3px var(--dark);
  }
  .libraryName {
    color: var(--dark);
    font-size: 13px;
  }
}
@media (max-height: 540px) and (max-width: 740px) {
  .top {
    row-gap: 4px;
  }
  .identity h1,
  .identity #no {
    display: none;
  }
  .top #back,
  .top #audio {
    height: 40px;
    width: 44px;
  }
}
#inside {
  gap: clamp(18px, 3vw, 54px);
  max-width: 1500px;
}
#library {
  padding: 0;
  max-width: min(840px, 96vw);
  width: 95vw;
  border: 0;
  overflow: auto;
  max-height: 90dvh;
}
#play .bottom button:disabled {
  opacity: 0.55;
  cursor: default;
}
#inside button:focus-visible,
#library button:focus-visible {
  outline: 3px solid #f19214;
  outline-offset: 2px;
}
@media (max-width: 740px) {
  #inside {
    gap: 12px;
  }
}
.route {
  display: grid;
  justify-items: center;
  gap: 16px;
}
@media (max-width: 740px) {
  .route {
    gap: 9px;
  }
}
@media (max-height: 650px) and (max-width: 740px) {
  #play {
    padding: 7px 11px 12px;
    gap: 8px;
  }
  .top {
    row-gap: 4px;
  }
  .top #back,
  .top #audio {
    height: 42px;
    width: 42px;
    border-radius: 14px;
  }
  .stars button {
    height: 35px;
    width: 35px;
  }
  .stars svg {
    width: 25px;
    height: 25px;
  }
  .identity #no {
    height: 30px;
    min-width: 32px;
    font-size: 17px;
    border-radius: 10px;
  }
  .identity h1 {
    font-size: 16px;
  }
  .identity .labels {
    gap: 0;
  }
  .libraryName {
    font-size: 12px;
  }
  .talk img {
    height: 40px;
    width: 40px;
  }
  #speech {
    font-size: 15px;
    padding: 6px 9px;
    min-height: 43px;
  }
  article {
    padding: 8px 10px;
    border-radius: 18px;
  }
  .bottom button {
    height: 45px;
    width: 45px;
  }
  .bottom {
    margin-top: 6px;
  }
  #check {
    font-size: 18px;
  }
  #inside,
  .side {
    gap: 7px;
  }
}
@media (max-height: 540px) {
  .top #back,
  .top #audio {
    height: 40px;
    width: 42px;
    border-radius: 14px;
  }
  .top #back svg {
    width: 25px;
    height: 25px;
  }
  #play {
    gap: 6px;
    padding: 5px 12px 10px;
  }
  article {
    padding: 6px 12px;
    border-radius: 19px;
  }
  .identity h1 {
    font-size: 17px;
  }
  .identity .labels {
    gap: 0;
  }
  .libraryName {
    font-size: 12px;
  }
  #inside {
    gap: 12px;
    grid-template-columns: 1.22fr 1fr;
  }
  .side {
    gap: 6px;
  }
  .bottom {
    margin-top: 6px;
  }
  #check {
    font-size: 20px;
  }
  .bottom svg {
    height: 24px;
    width: 24px;
  }
}

#trail {
  width: 100%;
  max-width: none;
  height: 100dvh;
  overflow: auto;
  position: relative;
  isolation: isolate;
  padding: 0 2vw;
  background: #edf3ff;
  color: #0f1a33;
  display: flex;
  flex-direction: column;
  margin: 0;
}
#trail:after,
#trail:before {
  display: none;
}
.mapTop,
.score,
#goMap,
.mapAudio {
  display: flex;
  align-items: center;
  gap: 12px;
}
.mapTop {
  padding: 12px 0;
  justify-content: space-between;
  flex: none;
}
.mapTop strong {
  color: #164ab9;
  font:
    900 clamp(13px, 1.4vw, 21px) var(--font-nunito, Nunito),
    sans-serif;
}
.mapTop h1 {
  margin: 0;
  font:
    800 clamp(26px, 3vw, 44px) / 1.06 var(--font-baloo, "Baloo 2"),
    sans-serif;
  color: var(--ink);
}
#goMap,
.mapAudio,
.score {
  background: white;
  box-shadow: 0 4px #bfd0ea;
  padding: 6px 16px;
  border-radius: 18px;
  color: var(--ink);
  min-height: 48px;
  font:
    900 18px var(--font-nunito, Nunito),
    sans-serif;
}
#goMap {
  margin: auto;
  text-align: left;
  font-size: 15px;
  color: #164ab9;
  line-height: 1.15;
}
#goMap img {
  width: 55px;
  height: 55px;
  object-fit: contain;
}
#goMap b {
  color: var(--ink);
  font:
    800 19px / 1.1 var(--font-baloo, "Baloo 2"),
    sans-serif;
}
.score {
  white-space: nowrap;
  gap: 7px;
}
.score span {
  color: #ffb300;
  font-size: 26px;
}
.mapAudio {
  background: #ffc02e;
  box-shadow: 0 4px #ba8200;
  gap: 6px;
}
.mapAudio svg {
  width: 22px;
  height: 22px;
  stroke: currentColor;
  fill: none;
  stroke-width: 2;
}
.isles {
  display: grid;
  grid-template-rows: repeat(5, 1fr);
  gap: clamp(9px, 1.5vh, 20px);
  flex: 1 0 auto;
}
#trail section {
  display: grid;
  grid-template-columns: 15% 1fr;
  background: var(--paper);
  border: 2px solid var(--edge);
  border-radius: 26px;
  box-shadow: 0 4px var(--shadow);
  align-items: center;
  padding: 0;
  min-height: 108px;
}
#trail h2 {
  font:
    800 clamp(18px, 1.8vw, 32px) / 1.03 var(--font-baloo, "Baloo 2"),
    sans-serif;
  color: var(--dark);
  padding: 0 10%;
  text-align: center;
  margin: 0;
  text-wrap: balance;
}
.route {
  position: relative;
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  align-items: center;
  height: 100%;
}
.road {
  position: absolute;
  width: 100%;
  height: 75%;
  top: 0;
  left: 0;
}
#trail .stop {
  position: relative;
  background: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 18px;
  border: none;
  box-shadow: none;
  font:
    900 clamp(14px, 1.14vw, 21px) / 1.07 var(--font-nunito, Nunito),
    sans-serif;
  color: var(--ink);
  text-wrap: balance;
  padding: 12px 3px 5px;
  min-width: 0;
}
.stop:nth-of-type(even) {
  top: -4%;
}
.stop:nth-of-type(odd) {
  top: 3%;
}
.disc {
  display: grid;
  place-items: center;
  position: relative;
  background: var(--berry);
  box-shadow:
    0 5px var(--dark),
    0 0 0 4px white;
  border-radius: 50%;
  width: clamp(44px, 6.6vh, 85px);
  aspect-ratio: 1;
  color: white;
  transition: transform 0.15s;
}
.disc svg {
  width: 58%;
  height: 58%;
}
.disc b {
  position: absolute;
  right: -12px;
  top: -5px;
  background: white;
  box-shadow: 0 2px #b9c6d9;
  color: var(--ink);
  border-radius: 20px;
  min-width: 24px;
  font:
    800 16px / 23px var(--font-baloo, "Baloo 2"),
    sans-serif;
  padding: 0 3px;
}
.mapStars {
  position: absolute;
  bottom: -14px;
  display: flex;
  padding: 0 5px;
  border-radius: 14px;
  background: white;
  box-shadow: 0 2px #c7d3e4;
}
.mapStars i {
  font:
    normal 17px / 18px Arial,
    sans-serif;
  color: #c8d4e6;
}
.mapStars .earned {
  color: #ffb300;
}
.stop[aria-current] .disc {
  outline: 4px solid #ffc02e;
  outline-offset: 4px;
}
.stop:is(:hover, :focus-visible) .disc {
  transform: translateY(-4px) scale(1.07);
}
@media (max-width: 1020px) {
  #trail section {
    min-height: 128px;
  }
  .mapAudio span {
    display: none;
  }
  .mapTop {
    gap: 7px;
  }
  #goMap {
    padding: 5px;
    gap: 5px;
  }
  #goMap b {
    font-size: 16px;
  }
  .score {
    padding: 5px 9px;
  }
}
@media (max-width: 800px) {
  .mapTop {
    flex-wrap: wrap;
  }
  .mapTop > div:first-child {
    margin-right: auto;
  }
  #goMap {
    order: 5;
    width: 100%;
    gap: 16px;
  }
  #goMap img {
    height: 42px;
    width: 42px;
  }
  #trail section {
    display: block;
    padding: 14px 0 8px;
  }
  #trail h2 {
    text-align: left;
    padding-left: 5%;
    font-size: 22px;
  }
  .route {
    height: auto;
  }
  .disc {
    width: 46px;
  }
  .mapAudio,
  .score {
    padding: 4px 8px;
    min-height: 40px;
    font-size: 15px;
  }
  .mapTop h1 {
    font-size: 23px;
  }
  .mapTop strong {
    font-size: 12px;
  }
}
@media (max-width: 620px) {
  #trail {
    padding: 0 3vw;
  }
  .route {
    grid-template-columns: 1fr;
    gap: 3px;
  }
  .road {
    display: none;
  }
  .route:before {
    content: "";
    position: absolute;
    left: 13%;
    top: 10%;
    bottom: 10%;
    border-left: 5px dotted var(--edge);
  }
  #trail .stop {
    flex-direction: row;
    text-align: left;
    justify-content: start;
    gap: 26px;
    font-size: 17px;
    padding: 12px 10px 15px 0;
    top: 0;
  }
  .disc {
    margin-left: calc(13% - 21px);
    flex: none;
  }
  .stop:nth-of-type(even) .disc {
    margin-left: calc(13% - 8px);
  }
  #trail h2 {
    margin-bottom: 7px;
  }
  .isles {
    gap: 16px;
  }
}
@media (max-width: 365px) {
  .mapTop strong {
    font-size: 10px;
  }
  .mapTop h1 {
    font-size: 19px;
  }
  .score {
    font-size: 13px;
    gap: 2px;
  }
}
#trail {
  justify-content: flex-start;
  gap: 6px;
  align-items: stretch;
}
#trail .stop {
  width: 100%;
  max-width: none;
  margin: 0;
}
#trail [data-theme="4"] {
  --berry: #a51957;
  --dark: #730d39;
  --edge: #ec9cbd;
  --shadow: #e19ebd;
  --paper: #fff6fa;
}
@media (max-width: 620px) {
  #trail .stop {
    text-wrap: pretty;
  }
  .mapTop {
    position: sticky;
    top: 0;
    background: #edf3ff;
    z-index: 5;
  }
}
@media (max-height: 540px) and (max-width: 540px) {
  #inside {
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }
}

[hidden]{display:none!important}button svg{width:24px;height:24px;flex:none}button{display:inline-flex;align-items:center;justify-content:center;gap:7px;line-height:1.15}button:disabled{opacity:.5;cursor:default;transform:none}button:focus-visible{outline:4px solid #ee8600;outline-offset:3px}
.pic{object-fit:contain;width:100px;height:100px;flex:none;pointer-events:none}
#trail{padding-bottom:16px;gap:10px}.mapTop{padding:10px 0 0}.mapTop strong{font-size:clamp(13px,1.3vw,19px)}.tabs{display:flex;align-items:center;gap:12px;justify-content:center;margin:1px 0 5px}.tabs button{min-height:42px;padding:6px 20px;font-size:17px}.tabs small{font-size:14px;background:#edf3ff;border-radius:10px;padding:4px 10px;color:#164ab9}.tabs svg{width:21px}
.disc .pic{width:82%;height:82%;object-fit:contain;position:absolute;filter:drop-shadow(0 2px 0 #0002)}.disc b,.mapStars{z-index:2}.disc{width:clamp(48px,7vh,78px)}.road{clip-path:inset(0 calc(50% / var(--len)) 0 0)}
@media(min-width:621px){.route{grid-template-columns:repeat(var(--len),minmax(0,1fr))}.isles{gap:clamp(10px,1.4vh,18px)}#trail .stop{padding-top:6px;gap:19px}#trail section{min-height:104px}}
#play{overflow:auto;justify-content:stretch;grid-template-rows:auto auto minmax(min-content,1fr) auto;min-height:0}
#play article{overflow:visible;min-height:min-content;padding:18px 2.2vw;align-self:stretch}
#inside{width:100%;min-height:0;display:grid;grid-template-columns:minmax(0,1.36fr) minmax(0,1fr);align-items:center;gap:clamp(16px,3vw,52px)}
#work,.choices,.tickets,.times,.side{display:flex;flex-direction:column;gap:14px;min-width:0;align-items:stretch;justify-content:center}
#work{font-size:clamp(16px,1.5vw,22px);text-align:center;max-width:850px}
#work button,.tickets button,.choices button{font-weight:900;font-size:inherit}
#work strong,.sumline,.meta,.first,.side h2,.tickets strong,.stepper b{font:800 clamp(20px,1.85vw,29px)/1.14 var(--font-baloo, "Baloo 2");color:var(--dark)}
.side{font-size:clamp(16px,1.45vw,22px);gap:16px}.side h2{font-size:clamp(21px,2vw,32px);text-wrap:pretty;margin:0;color:var(--ink)}
.meta,.example,.purse,.stepper,.duo,.cards,.parts,.move,.months,.tokens,.receipts button,.loose,.times button{display:flex;justify-content:center;align-items:center;gap:12px}
.meta{justify-content:space-between;flex-wrap:wrap;gap:6px;color:var(--berry);font-size:clamp(18px,1.5vw,24px)}.example{font:900 16px var(--font-nunito, Nunito);min-height:44px;padding:6px 12px;gap:5px;align-self:flex-start}.example svg{width:18px;height:18px}
#speech.ok{border-color:#60c992;color:#075a3d}#speech.warn,#speech.hinting{border-color:#ffc02e;color:#733508}
#work .active,.choices .active{background:var(--berry);color:white;box-shadow:0 4px var(--dark);border-color:var(--berry)}#work .active strong{color:white}
.sumline,.first,.previous,.reminder{background:var(--paper);padding:12px;border-radius:16px;border:2px solid var(--edge);white-space:pre-wrap}.previous{font-size:16px}.reminder{padding:9px 12px;font-size:17px}
.cards,.duo,.parts{align-items:stretch;gap:14px}.duo>*,.cards>*,.parts>*{flex:1 1 0;min-width:0}.pick,.boxy,.parts button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:18px 10px;border:2px solid var(--edge);border-radius:23px;background:var(--paper);text-align:center}
.pick{touch-action:none;cursor:grab;position:relative;overflow-wrap:anywhere}.pick b{background:#ffe190;color:#55320a;border-radius:9px;padding:4px 9px;font-size:15px}.pick span{font-size:clamp(15px,1.3vw,20px);font-weight:800}.pick.used,.chosen{border:3px solid #0b9969;background:#f0fff5}.pick img,.boxy>.pic{width:clamp(70px,8vw,141px);height:clamp(70px,13vh,130px)}
.tickets button,.choices button{justify-content:start;text-align:left;padding:12px;gap:10px;min-height:52px}.tickets button span{flex:1}.tickets button b{font-size:16px;min-width:27px;text-align:center;padding:4px 5px;background:var(--paper);border-radius:10px}.tickets strong{display:block;margin-top:4px;font-size:17px;color:var(--berry)}.tickets img{width:45px;height:45px}.tickets .placed{background:var(--paper);border-style:solid}.tickets button:not(.placed){border-style:dashed}
.stepper{gap:8px}.stepper button{width:48px;min-height:46px;padding:4px;flex:none}.stepper b{min-width:46px;font-size:21px}.fill{width:min(100%,500px);height:22px;border-radius:16px;background:white;border:2px solid var(--edge);overflow:hidden}.fill i{display:block;height:100%;border-radius:18px;background:var(--berry);animation:slide .3s ease-out;transform-origin:left}
.tokens{gap:4px;flex-wrap:wrap;min-height:36px}.tokens img{height:clamp(30px,3.25vw,52px);width:clamp(30px,3.25vw,52px)}.loose{flex-wrap:wrap}.months{flex-wrap:wrap;gap:5px}.months b{font-size:16px;color:var(--dark);padding:15px 10px;background:white;border:2px solid var(--edge);border-radius:10px;border-top:8px solid var(--berry)}.months b.checked{background:#ffebae}
.receipts{display:grid;grid-template-columns:1fr 1fr;gap:14px}.receipts button{padding:20px 6px}.receipts strong{display:block;margin-top:6px}.receipts button img{width:27%;height:76px}.times button i{font-style:normal;font-weight:900;border-radius:10px;background:#e8ecf6;color:#273454;padding:10px 0;flex:1}.times b{width:24%}.times i.free{background:#99edc0;color:#084e36}.times i.due{outline:4px solid #ffb101}
.store{background:#ffedc2;overflow:hidden;border-radius:25px;border:3px solid #773d24;box-shadow:0 5px #71391d;padding:0 0 14px}.awning{height:36px;background:repeating-linear-gradient(90deg,#f45445 0 8.3333%,#fffafa 8.3333% 16.6666%);border-bottom:3px solid #783319;box-shadow:0 5px #a83f192c,inset 0 -8px #87310d1c;border-radius:0 0 14px 14px}
.stand{display:flex;align-items:center;justify-content:center;gap:20px;padding:12px;background:linear-gradient(#ffe6bb,#fff5d9)}.stand img{height:clamp(80px,14vh,160px);width:clamp(80px,14vh,160px)}
.stand span{font-size:18px;background:white;color:#783319;border:3px solid #a85e35;border-radius:16px;padding:8px 24px;box-shadow:0 4px #e7b87a}.stand span:first-letter{text-transform:uppercase}.stand strong{display:block!important;font-size:clamp(24px,2.3vw,36px)!important}
.till{background:#b06232;border-top:4px solid #773d24;box-shadow:0 15px #b06232;padding:6px 12px 0;display:flex;align-items:center;gap:13px}.till strong{color:white!important}.till>div{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:7px;background:#fff7e4;box-shadow:inset 0 5px #e8cda8;border:3px solid #71391d;min-height:80px;border-radius:16px;padding:8px;flex:1;font-size:17px;color:#78411d}
.purse{padding-top:3px}.purse img{width:70px;height:70px}.walletButton{padding:9px 14px;touch-action:none;cursor:grab;background:var(--paper)}.piece{background:none;border:none;padding:0;box-shadow:none;min-height:46px}.cash{font:800 26px var(--font-baloo, "Baloo 2");display:grid;place-items:center;min-width:48px;height:48px;border-radius:50%;background:#ffd350;color:#804211;border:3px solid #9e5e1e;box-shadow:0 3px #a96927,inset 0 0 0 4px #ffeda2}.cash.c1,.cash.c2{width:80px;border-radius:9px;color:#073967;background:#96d8ff;box-shadow:0 3px #2352a5,inset 0 0 0 4px #e1f3ff;border-color:#21579a}.cash.c2{color:#442567;background:#daacff;box-shadow:0 3px #552998,inset 0 0 0 4px #f5e3ff;border-color:#7141a9}
#library{width:min(92%,580px);border:3px solid var(--edge);border-radius:24px;padding:26px;color:var(--ink);font-size:18px}#library::backdrop{background:#12224888}#library h2{margin:0 0 10px;color:var(--dark)}#library button{margin-top:22px;text-align:center}
.pointer{position:relative;outline:5px solid #ffaf00!important}.pointer:after{content:"";position:absolute;z-index:9;width:56px;height:56px;right:-15px;bottom:-16px;background:center/contain no-repeat url("DEDO");animation:bounce .75s infinite alternate;pointer-events:none}
.ghost{position:fixed;pointer-events:none;transform:translate(-50%,-50%);z-index:200;filter:drop-shadow(1px 6px 5px #14244554)}.ghost img{width:85px;height:85px}.piece:last-child,.tokens img:last-child,.placed img,#speech.ok img,.won.current{animation:pop .32s ease-out}
@keyframes pop{from{transform:scale(.72) translateY(-8px)}70%{transform:scale(1.07)}}@keyframes bounce{from{transform:translate(10px,12px)}to{transform:translate(-3px,-3px)}}@keyframes slide{from{transform:scaleX(.82)}}
@media(max-height:810px){#work,.side,.tickets,.choices{gap:12px}#play article{padding-block:13px}.boxy,.pick{padding-block:11px;gap:8px}.boxy>.pic{height:74px}.tickets button{padding:8px 10px}.sumline{padding:9px 6px}}
@media(max-width:1020px){#inside{grid-template-columns:1.18fr 1fr}.cards,.duo,.parts,.move{gap:9px}.stepper button{width:44px}.stepper b{min-width:25px;font-size:18px}.pick{padding-inline:5px}.pick strong{font-size:18px!important}.tickets button{padding:7px}.tickets img{width:32px}.walletButton{padding:6px}.boxy{padding-inline:6px}.receipts button{flex-wrap:wrap}.side{gap:11px}}
@media(max-width:900px) and (orientation:portrait),(max-width:740px){
#play{padding:12px 14px 18px;gap:12px}#inside{grid-template-columns:1fr;gap:19px;max-width:690px}#work{gap:10px}.side{gap:10px}.side h2{font-size:21px}.meta{flex-wrap:wrap}.tickets button,.choices button{padding:8px 10px}.pick{padding:10px 6px}.pick img,.boxy>.pic{height:68px;width:68px}.talk img{width:52px;height:52px}#speech{font-size:18px;min-height:48px;padding:7px 10px}.boxy{gap:6px}.sumline{padding:9px}.bottom{position:sticky;bottom:0;z-index:15;box-shadow:0 12px 0 6px var(--ground),0 -4px 8px var(--ground);background:var(--ground);padding:5px 0 0;gap:9px}#play article{padding:14px}.identity{max-width:43%}.parts{gap:6px}.parts button{padding:10px 4px}.tokens img{width:34px;height:34px}
}
@media(max-width:740px){.identity{max-width:100%}.top #adultButton{display:flex;width:44px}.top #audio,.top #back{width:44px;height:44px}.stars button{width:41px;height:41px}.stars i{width:9px}#progress{margin:0}.top{flex-wrap:wrap}.libraryName{display:none}.identity h1{font-size:20px}.bottom #check{font-size:21px}.bottom button{width:46px;height:48px}.bottom svg{width:24px;height:24px}.pic{max-width:100%}.pick span{font-size:14px}}
@media(max-width:620px){.tabs button{padding:6px;font-size:14px;gap:4px}.tabs small{padding:4px;font-size:12px}.tabs{gap:7px}.tabs svg{display:none}.mapTop{padding-top:10px}.mapTop strong{font-size:11px}.mapTop h1{font-size:22px}.mapTop .score{font-size:13px;gap:3px}.mapTop .score span{font-size:19px}.isles{grid-template-rows:none}.mapTop{position:static}#trail .stop{padding-block:11px}.purse{gap:7px}.purse img{width:42px;height:42px}.cash.c1,.cash.c2{width:59px}.stand{gap:7px}.stand span{padding:7px}.till{flex-direction:column;gap:2px;padding:6px}.till>div{width:100%;min-height:62px}.stepper{gap:4px}.stepper button{width:42px}.duo,.cards{gap:7px}.times button{padding:8px;gap:5px}.times b{width:25%}.cards .pick strong{font-size:16px!important}.cards .pick img{width:56px;height:56px}.pick span{font-size:13px}.boxy strong{font-size:17px!important}.boxy b{font-size:15px}.receipts{gap:8px}.receipts button{padding:9px 4px;gap:4px}.side .meta{font-size:17px}#work strong,.sumline{font-size:18px}.tickets button strong{font-size:16px}.months b{padding:9px 5px}.pick b{font-size:13px;padding-inline:4px}.pick{overflow-wrap:anywhere}.move{flex-wrap:wrap}.top{gap:4px}.talk img{width:38px;height:38px}}
@media(max-width:370px){.top #adultButton{order:5}.identity{width:78%;justify-content:start}.tabs button{font-size:12px}.stepper button{width:38px;min-width:0}.purse img{display:none}.mapTop>div:first-child{width:100%}.boxy button:not(.stepper button){padding:6px}.side h2{font-size:19px}.cards .pick strong{font-size:15px!important}.cards .pick img{height:44px;width:44px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
#play:before,#play:after{display:none}#play{background:radial-gradient(circle at 1% 15%,color-mix(in srgb,var(--edge) 45%,transparent) 0 115px,transparent 116px),radial-gradient(circle at 96% 100%,color-mix(in srgb,var(--edge) 45%,transparent) 0 150px,transparent 151px),var(--ground)}
#check:before,.tabs button:before,.move button:before,#library button:before{content:none!important}
.mapTop{padding-block:8px 0}.tabs{margin:0 0 3px}.tabs button{min-height:44px}.top #audio{display:flex}.isles{grid-template-rows:none}
#trail{gap:9px}.route{min-height:0}.side .choices{font-size:clamp(16px,1.3vw,20px)}.move button{font-size:17px}
@media(min-width:801px) and (max-height:820px){.disc{width:clamp(42px,6.4vh,55px)}#trail section{min-height:99px}.mapTop #goMap img{width:44px;height:44px}.isles{gap:10px}#trail .stop{font-size:clamp(14px,1.12vw,17px);padding-block:8px 6px}.mapTop h1{font-size:32px}#trail{gap:8px}}
@media(min-width:801px) and (max-height:765px){.mapTop #goMap img{height:40px}.mapTop strong{font-size:14px}.mapTop h1{font-size:28px}#trail section{min-height:90px}#trail .stop{font-size:14px;gap:17px}.tabs button{min-height:40px;padding-block:2px}}
@media(min-width:801px) and (min-height:821px){.isles{grid-template-rows:repeat(5,1fr)}}
@media(min-width:621px) and (max-width:800px){#trail section{min-height:130px}#trail .disc{width:50px}.isles{grid-template-rows:repeat(5,1fr)}}
@media(max-width:740px){#play .identity .labels{display:block}#play .identity .libraryName{display:none}.top #audio{justify-content:center}}
@media(max-height:755px) and (min-width:901px){#play{gap:9px;padding-top:9px}.boxy,.pick{gap:6px}#speech{font-size:19px}.talk img{height:54px;width:54px}.top .identity{padding-block:4px}.boxy>.pic{height:59px}.tickets button,.choices button{padding:7px}.side h2{font-size:22px}.side{gap:10px}.bottom button{height:49px}.till>div{min-height:69px}}
.flight{position:fixed;pointer-events:none;z-index:50;transform-origin:center}
#work .resultMark{font-size:18px}.till:has(.piece)>div>span{display:none}
#play .side .example:hover{background:var(--paper)}.reminder+div{margin:0}
@media(prefers-contrast:more){button{border-color:currentColor}.mapStars i:not(.earned){color:#4f5973}}

@media(min-width:741px) and (max-width:900px) and (orientation:portrait){
#work[data-phase="win"] .stand,#work[data-phase="why"] .stand{padding-block:4px}
#work[data-phase="win"] .stand img,#work[data-phase="why"] .stand img{height:78px}
#work:is([data-phase="win"],[data-phase="why"]) .purse{display:none}}
@media(max-width:740px){#work:is([data-phase="win"],[data-phase="why"]) .purse{display:none}
#work .stand img{height:75px}#work .stand{padding:5px}.till>div{min-height:66px}.purse img{height:55px}
.side .first,.reminder{font-size:16px;padding:7px}.bottom button{flex-shrink:0}.bottom #check{font-size:clamp(15px,4.5vw,20px);gap:1px}.bottom #check svg{width:20px}}
@media(max-width:400px){.move button{padding-inline:8px}.bottom{gap:6px}.top #audio{width:42px}}
#work .pic,button .pic{user-select:none}


/* Mesas de investigação */
.summaryPair{display:block;text-align:left;font:800 clamp(15px,1.17vw,19px)/1.24 var(--font-nunito, Nunito);color:#192c49}.summaryPair b{color:var(--berry);font-weight:1000}.summaryPair+.summaryPair{padding-top:6px}
.pickGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.tagChoice{display:grid;grid-template-columns:auto 1fr auto;gap:8px;text-align:left;background:var(--paper);padding:14px 10px;min-height:100px}
.tagChoice .pic,.bag .pic,.priceTable .pic,.calTitle .pic,.race .pic{width:clamp(44px,5.5vw,84px);height:clamp(44px,5.5vw,84px)}
.tagChoice strong{display:block;margin-top:4px}.tagChoice svg{width:21px;height:21px}
.bag,.calendarBox,.priceTable,.race>div,.demoBox{background:var(--paper);border-radius:22px;padding:15px;border:2px solid var(--edge)}
.bag,.age,.calTitle,.dateStrip,.ticks,.race>div,.demoProgress,.demoKeys,.priceTable span{display:flex;align-items:center;justify-content:center;gap:10px}
.bag{background:#fff7da;border-color:#f6bd58;gap:10px;padding:8px}.bag span{margin-right:auto;color:#794014;font-size:17px}.bag i,.bag .pic{width:clamp(33px,3.5vw,54px);height:clamp(33px,3.5vw,54px)}.bag i{border:2px dashed #d6a963;border-radius:14px}
.bag .pic:last-child{animation:pop .3s}
.priceTable{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:12px}.priceTable span:has(img){justify-content:start}.priceTable span:nth-child(-n+3){color:var(--dark);font-weight:1000}.priceTable .pic{max-height:54px}
.calendarBox,.race,.demoBox{display:flex;flex-direction:column;gap:18px;align-items:stretch}.calendarBox>.pic{align-self:center}.age{justify-content:space-between}.ticks{gap:4px}.ticks i{background:#fff;border-radius:5px;display:grid;place-items:center;color:white;font:900 15px var(--font-nunito, Nunito);flex:1;height:35px;border:2px solid var(--edge)}.ticks .spent{background:var(--berry);border-color:var(--berry)}.ticks .void{visibility:hidden}.ticks.ten i{height:65px;border-radius:10px;font-size:20px}
.dateStrip{padding:10px 0}.dateStrip i{border-radius:13px;flex:1;height:80px;display:flex;align-items:center;flex-direction:column;border:2px solid var(--edge);background:white;font:800 24px var(--font-baloo, "Baloo 2");border-top:8px solid var(--berry)}.dateStrip .now{background:#fff2b0;outline:4px solid #ffb400}.dateStrip .pic{width:26px;height:26px}.race{gap:14px}.race>div{gap:20px}.race>div>div{flex:1;display:grid;grid-template-columns:auto auto;text-align:left;gap:8px}.race .fill,.race small{grid-column:1/-1}.race>div+div .fill i{background:#09895d}.race b{text-align:right}.race small{font-size:16px}
.fracTag{font:800 28px var(--font-baloo, "Baloo 2")}.parts .tokens{max-width:160px;display:grid;grid-template-columns:repeat(2,1fr);gap:2px}.parts .tokens img{width:clamp(33px,3.7vw,55px);height:clamp(33px,3.7vw,55px)}
.demoBox{padding:13px;gap:12px;color:var(--dark)}.demoProgress{gap:5px}.demoProgress i{height:7px;border-radius:20px;background:var(--edge);flex:1}.demoProgress .done{background:var(--berry)}.demoKeys button{min-height:44px;font-size:16px;padding:6px 10px}.demoKeys button:nth-child(2){min-width:123px}
#play .pointer{position:relative;isolation:isolate}.first{font-size:clamp(17px,1.45vw,22px)}
#play .active.used{background:var(--berry);border-color:#ffbc00}
@media(max-width:1100px){.pickGrid{gap:10px}.tagChoice{padding-inline:8px;gap:5px}.tagChoice img.pic{width:44px;height:44px}.tagChoice svg{width:17px}.calendarBox{padding:12px}.demoKeys{gap:6px}.demoKeys button{padding-inline:9px}.bag span{font-size:15px}.side .choices button{padding:10px}.summaryPair{font-size:15px}}
@media(max-height:800px){.calendarBox,.demoBox{gap:12px}.boxy small{line-height:1.05}.demoBox h2{font-size:21px}.pick{padding-block:9px}.pick img{height:83px}.tagChoice{min-height:92px}}
@media(max-width:740px){.demoBox h2{display:none}.demoBox{padding:8px;gap:6px}.pickGrid{gap:9px}.tagChoice{display:flex;flex-direction:column;align-items:center;text-align:center;position:relative;font-size:15px!important;padding:8px 5px;min-height:104px}.tagChoice svg{position:absolute;right:6px;top:8px}.priceTable{padding:8px;gap:6px}.priceTable span{gap:3px}.priceTable .pic{width:30px;height:37px}.priceTable button{min-height:44px;padding:4px}.bag{gap:4px}.bag .pic,.bag i{width:29px;height:29px}.calendarBox{gap:12px;padding:9px}.dateStrip{gap:6px}.dateStrip i{font-size:20px;height:68px}.ticks{gap:2px}.ticks i{height:28px;border-width:1px;font-size:10px}.ticks.ten i{height:40px}.parts .tokens img{width:26px;height:26px}.race>div{padding:10px;gap:8px}.race .pic{width:41px}.age{font-size:15px}.demoKeys button:nth-child(2){min-width:111px}.demoKeys button{padding:6px}}


.screenOnly{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden;white-space:nowrap}
.evidence{display:flex;align-items:stretch;gap:16px}.evidence>div{border:2px solid var(--edge);border-radius:24px;background:var(--paper);display:flex;flex:1 1 0;min-width:0;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:28px 12px;text-align:center;font:800 clamp(19px,2vw,30px)/1.12 var(--font-baloo, "Baloo 2");color:var(--dark)}
.evidence img.pic{width:clamp(68px,10vw,138px);height:clamp(68px,10vw,138px)}
.loose .freeMoney,.put{background:none;border:2px solid transparent;box-shadow:none;padding:4px}.freeMoney{cursor:grab;touch-action:none;border-radius:15px}.loose .freeMoney.active{background:#ffefb7!important;border-color:#e69300!important;box-shadow:none!important}
.put{display:flex;flex-direction:column;gap:4px;padding:5px 15px}.put img{width:clamp(67px,8vw,110px);height:clamp(67px,10vh,110px)}.put.target,.put:hover:not(:disabled),.freeMoney:hover{background:white;border:2px dashed var(--berry)}
.destination:has(.target){outline:3px solid #ffb500;outline-offset:2px}.destination{gap:7px}.destination .tokens{gap:1px}.destination .tokens img{width:clamp(25px,2.3vw,38px);height:clamp(25px,2.3vw,38px)}
.loose{gap:6px;min-height:51px}.loose .tokens img{width:clamp(25px,2.65vw,43px);height:clamp(25px,2.65vw,43px)}
@media(max-width:740px){
#work[data-phase="why"] .pic{width:60px;height:60px}.evidence{gap:10px}.evidence>div{font-size:17px;padding:10px;gap:6px}
#work[data-phase="win"] .cards,#work[data-phase="win"] .purse,#work[data-phase="win"] .loose,#work[data-phase="win"] .stepper{display:none}
#work .freeMoney{max-width:100%}.loose .tokens img{width:22px;height:22px}.freeMoney .tokens{gap:1px}.put img.pic{width:55px;height:55px}.destination .tokens{gap:1px}.destination .tokens img{width:21px;height:21px}.loose strong{font-size:16px!important}
#play article{padding:11px 10px}#play #inside{gap:12px}.tickets button,.choices button{font-size:15px;padding:6px 8px}.tickets{gap:8px}.tickets button strong{margin-top:2px}.side h2{font-size:18px}.side .example{font-size:14px}.side{gap:9px}.side .meta{font-size:16px}.sumline{font-size:16px}.stepper{max-width:100%}
}
@media(max-height:790px) and (min-width:901px){.destination .put img{height:60px}.side .first{padding-block:7px}.tickets button{padding-block:6px}.side h2{font-size:22px}.side{gap:10px}.tickets{gap:9px}.reminder,.previous{padding:6px 8px}.boxy{gap:7px}}

@media(max-width:620px){
.cards .pick{padding:7px 4px;gap:6px}.cards .pick.used b{position:absolute;top:3px;left:3px;font-size:11px;padding:2px 4px}
.cards .pick.used img{margin-top:12px;height:42px;width:42px}
#play .tickets button{min-height:55px;gap:6px;line-height:1.09}.tickets button img.pic{width:24px;height:24px}
#play:has(.tickets) .side h2{font-size:16px}
#play:has(.tickets) .sumline{padding:6px}
#play:has(.tickets) .tickets strong{font-size:14px}
#play .first{font-size:15px;padding:6px}
#play:has(.store) .stand img{height:58px}
#play:has(.store) .awning{height:23px}
#play:has(.store) #inside{gap:10px}
#play:has(.store) .purse{padding-top:0}
}

@media(max-width:620px){
 #play:has(.store) .side:has(.first+.first){gap:6px}
 #play:has(.store) .side:has(.first+.first) .first{font-size:14px;padding:4px}
 #play:has(.store) .side:has(.first+.first) h2{font-size:16px}
 #play:has(.store) .till{flex-direction:row;padding:6px;gap:4px}
 #play:has(.store) .till strong{font-size:15px}
 #play:has(.store) .till>div{padding:5px;gap:5px;min-height:62px;font-size:15px}
 #play:has(.store) .piece .cash{height:38px;min-width:38px;font-size:21px}
 #play:has(.store) .piece .cash.c1,#play:has(.store) .piece .cash.c2{width:45px}
 #play:has(.store) .piece{min-height:44px;min-width:44px}
}

:host{display:block;isolation:isolate;color:var(--ink);letter-spacing:normal;text-align:left;font:normal 16px/1.28 sans-serif}
#surface{width:100%;height:100%;font-family:var(--font-nunito, Nunito),sans-serif}
#surface.field #play{height:100%;min-height:0}
.field #play .top{justify-content:space-between}
.exitMap{flex:none;padding:9px;min-height:44px}
#notice{position:absolute;left:50%;bottom:5px;transform:translateX(-50%);background:#fff5cd;border-radius:10px;color:#482d08;padding:6px 12px;z-index:18;pointer-events:none}
#surface[inert] #check{opacity:.65}
@media(max-width:650px){.exitMap{padding:6px}.mapTop .score{margin-left:auto}.mapTop{gap:6px}.mapTop>div:first-of-type{flex:auto}.mapTop>div:first-of-type strong{font-size:10px}}
/* Tablet deitado e baixo: a barraca da troca e a lista de cinco comprovantes cabem sem rolar. */
@media(max-width:1020px) and (max-height:700px){.store.swap .awning{height:24px}.store.swap .swapline{padding-block:8px}.store.swap .offerline{padding-block:6px}.receipts:has(>:nth-child(5)) button{padding-block:8px}}
/* Tela baixa: os botões do fim da estrela ficam dois por linha, e o de seguir não sai da tela. */
@media(min-width:741px) and (max-height:699px){#play .side .endActions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));width:100%}#play .side .endActions button{width:100%;white-space:normal}}
`
