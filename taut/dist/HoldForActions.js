(() => {
var h=globalThis.TautPlugin,l=globalThis.TautOpt;var u="taut-hold-for-actions-held",m={shift:"Shift",alt:"Alt",control:"Control",meta:"Meta"},f=':is(.p-threads_flexpane, .p-threads_view, [data-qa="threads_flexpane"], [data-qa="threads_view"])',v=':is(.c-message_actions__container, .c-message_actions__group[data-qa="message-actions"]):not(:has([aria-expanded="true"]))';function b(o){let t=o?`${f} `:"",a=`html:not(.${u}):not(:has(.p-message_actions_menu)) ${t}${v}`;return`
${a} {
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
${a} :is(.c-message_actions__group, .c-message_actions__overflow_item, .c-message_actions__button) {
  visibility: hidden !important;
  pointer-events: none !important;
}
`}function r(o,t){switch(t){case"alt":return o.altKey;case"control":return o.ctrlKey;case"meta":return o.metaKey;default:return o.shiftKey}}var d=class extends h{static id="HoldForActions";static pluginName="Hold For Actions";static description="Only shows the message hover action toolbar while a configured key is held, keeping it visible when the overflow menu is open";static authors=[{name:"Ingo Wolf",url:"https://github.com/ingoau"}];static category="messages";static defaultConfig={enabled:!1,key:l.select([{value:"shift",label:"Shift"},{value:"alt",label:"Alt / Option"},{value:"control",label:"Ctrl"},{value:"meta",label:"Cmd / Meta"}],"shift","Key to hold while hovering a message to reveal its action toolbar",{label:"Hold key"}),threadsOnly:l(!1,"Only hide the hover toolbar in threads, leaving channels and DMs unchanged",{label:"Only in threads"})};start(){let t=this.config.key==="alt"||this.config.key==="control"||this.config.key==="meta"?this.config.key:"shift";this.api.setStyle(b(this.config.threadsOnly===!0),"toolbar");let a=!1,i=e=>{e!==a&&(a=e,document.documentElement?.classList.toggle(u,a))},s=()=>i(!1),y=e=>{i(e.key===m[t]||r(e,t))},p=e=>{i(r(e,t))},c=e=>{i(r(e,t))},g=()=>{document.hidden&&s()},{signal:n}=this.api;window.addEventListener("keydown",y,{capture:!0,signal:n}),window.addEventListener("keyup",p,{capture:!0,signal:n}),window.addEventListener("pointermove",c,{capture:!0,passive:!0,signal:n}),window.addEventListener("pointerdown",c,{capture:!0,passive:!0,signal:n}),window.addEventListener("blur",s,{signal:n}),document.addEventListener("visibilitychange",g,{signal:n}),n.addEventListener("abort",s,{once:!0}),this.log("Started")}};return d;

})()