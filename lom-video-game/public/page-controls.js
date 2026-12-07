export function pageControls(button,{back='menu',backLabel='Back to main menu'}={}) {
  return `<div class="page-float-controls">
    ${button('<span aria-hidden="true">←</span>',back,{css:'page-float-control page-float-back',label:backLabel})}
    ${button('<span aria-hidden="true">↑</span>','page-scroll-top',{css:'page-float-control page-float-up',label:'Back to top'})}
  </div>`;
}
