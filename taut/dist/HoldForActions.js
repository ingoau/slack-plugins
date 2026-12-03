(() => {
var u=globalThis.TautPlugin,h=globalThis.TautOpt;var r="taut-hold-for-actions-held",f={shift:"Shift",alt:"Alt",control:"Control",meta:"Meta"},y=':is(.c-message_actions__container, .c-message_actions__group[data-qa="message-actions"]):not(:has([aria-expanded="true"]))',v=`
html:not(.${r}):not(:has(.p-message_actions_menu)) ${y} {
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
html:not(.${r}):not(:has(.p-message_actions_menu)) ${y} :is(.c-message_actions__group, .c-message_actions__overflow_item, .c-message_actions__button) {
  visibility: hidden !important;
  pointer-events: none !important;
}
`;function l(n,o){switch(o){case"alt":return n.altKey;case"control":return n.ctrlKey;case"meta":return n.metaKey;default:return n.shiftKey}}var c=class extends u{static id="HoldForActions";static pluginName="Hold For Actions";static description="Only shows the message hover action toolbar while a configured key is held, keeping it visible when the overflow menu is open";static authors=[{name:"Ingo Wolf",url:"https://github.com/ingoau"}];static category="messages";static defaultConfig={enabled:!1,key:h.select([{value:"shift",label:"Shift"},{value:"alt",label:"Alt / Option"},{value:"control",label:"Ctrl"},{value:"meta",label:"Cmd / Meta"}],"shift","Key to hold while hovering a message to reveal its action toolbar",{label:"Hold key"})};start(){let o=this.config.key==="alt"||this.config.key==="control"||this.config.key==="meta"?this.config.key:"shift";this.api.setStyle(v,"toolbar");let i=!1,a=t=>{t!==i&&(i=t,document.documentElement?.classList.toggle(r,i))},s=()=>a(!1),p=t=>{a(t.key===f[o]||l(t,o))},m=t=>{a(l(t,o))},d=t=>{a(l(t,o))},g=()=>{document.hidden&&s()},{signal:e}=this.api;window.addEventListener("keydown",p,{capture:!0,signal:e}),window.addEventListener("keyup",m,{capture:!0,signal:e}),window.addEventListener("pointermove",d,{capture:!0,passive:!0,signal:e}),window.addEventListener("pointerdown",d,{capture:!0,passive:!0,signal:e}),window.addEventListener("blur",s,{signal:e}),document.addEventListener("visibilitychange",g,{signal:e}),e.addEventListener("abort",s,{once:!0}),this.log("Started")}};return c;

})()