const escape = value => String(value??'').replace(/[&<>"']/g,character=>({
  '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
})[character]);

const field = (label,name,type='text',options='') =>
  `<label>${label}<input name="${name}" type="${type}" ${options}></label>`;
const submit = (label,value='update',css='primary') =>
  `<button class="btn ${css}" type="submit" value="${value}">${label}</button>`;
const newPassword = (required=false,minimum=4) => field(required?'Password':'New password (optional)','password','password',
  `autocomplete="new-password" minlength="${minimum}" maxlength="128" ${required?'required':''}`);
const currentPassword = (required=false) => field('Your current password','currentPassword','password',
  `autocomplete="current-password" maxlength="1024" ${required?'required':''}`);
const nameField = (name='') => field('Display name','displayName','text',`maxlength="100" value="${escape(name)}"`);
const accountRole=user=>user.creator?'Creator':user.developer?'Developer':'Player';

export function accountSettingsMarkup(user) {
  return `<div class="account-settings">
    ${user.linkedStudio?`<p class="sub">Signed in as <strong>${escape(user.displayName||user.name)}</strong> · ${accountRole(user)}</p>
    <p>Manage your sign-in and password in Legend of Myria Studio.</p>`:`<form data-account-form="profile">
      <p class="sub">Username · <strong>${escape(user.name)}</strong> · ${accountRole(user)}</p>
      ${nameField(user.displayName)}
      <details><summary>Change password</summary>
        ${currentPassword()}${newPassword(false,user.studio?10:4)}
      </details>
      <div>${submit('Save Changes')}</div>
    </form>`}
    <p data-account-notice role="status"></p>
    ${user.developer?`<section class="account-directory" aria-label="Account management">
      <h3>Manage Accounts</h3>
      <div data-account-directory aria-live="polite">Loading accounts…</div>
    </section>`:''}
  </div>`;
}

function accountDirectoryMarkup(accounts, user) {
  const sorted=[...accounts].sort((left,right)=>left.username.localeCompare(right.username));
  return `<details>
    <summary>Add Account</summary>
    <form data-account-form="create">
      ${user.studio&&!user.linkedStudio?`<label>Account type <select name="kind"><option value="player">Player</option><option value="studio">Studio administrator</option></select></label>`:''}
      ${field('Username','username','text','autocomplete="off" maxlength="100" required')}${nameField()}${newPassword(true)}
      <div data-studio-password hidden>${currentPassword()}</div>
      <div>${submit('Add Account','create')}</div>
    </form>
  </details>
  <ul class="account-list">
    ${sorted.map(entry=>{
      const own=entry.username===user.name&&entry.kind===(user.studio?'studio':'player');
      return `<li><details>
        <summary>${escape(entry.username)} <small>${accountRole(entry)}${entry.active?'':' · Deleted'}</small></summary>
        <form data-account-form="edit" data-id="${escape(entry.id)}" data-kind="${escape(entry.kind)}" data-username="${escape(entry.username)}">
          ${nameField(entry.displayName)}${own?'':newPassword(false,entry.kind==='studio'?10:4)}${entry.kind==='studio'?currentPassword(true):''}
          <div class="account-actions">${submit('Save Changes')}${own?'':entry.active
            ?submit('Delete Account','delete','quiet'):submit('Restore Account','restore','quiet')}</div>
        </form>
      </details></li>`;
    }).join('')}
  </ul>`;
}

export function wireAccountSettings(container, user, request, onProfile) {
  const notice=container.querySelector('[data-account-notice]');
  const directory=container.querySelector('[data-account-directory]');
  const paint=accounts=>{
    if (directory) directory.innerHTML=accountDirectoryMarkup(accounts,user);
  };
  if (directory) request('accounts').then(result=>paint(result.accounts)).catch(error=>{
    directory.textContent=error.message;
  });
  container.addEventListener('change',event=>{
    if (event.target.name!=='kind') return;
    const confirmation=event.target.form.querySelector('[data-studio-password]');
    confirmation.hidden=event.target.value!=='studio';
    event.target.form.elements.password.minLength=confirmation.hidden?4:10;
    confirmation.querySelector('input').required=!confirmation.hidden;
  });
  container.addEventListener('submit',async event=>{
    const form=event.target;
    if (!form.dataset.accountForm) return;
    event.preventDefault();
    if (form.dataset.saving) return;
    const entered=new FormData(form);
    const action=event.submitter?.value??'update';
    const self=form.dataset.accountForm==='profile';
    const kind=form.dataset.kind??entered.get('kind')??'player';
    if (action==='delete'&&!window.confirm(`Delete ${form.dataset.username}’s account? They will be signed out and lose access.`)) return;
    const payload={
      displayName:entered.get('displayName')??'', password:entered.get('password')??'',
      currentPassword:entered.get('currentPassword')??''
    };
    if (!self) Object.assign(payload,{
      kind,action,username:entered.get('username'),
      id:kind==='studio'?Number(form.dataset.id):form.dataset.id
    });
    form.dataset.saving='true';
    const buttons=[...form.querySelectorAll('button')];
    buttons.forEach(button=>{button.disabled=true;});
    notice.textContent='';
    notice.setAttribute('role','status');
    try {
      const result=await request(self?'account':'accounts',payload);
      if (self) onProfile(result);
      else {
        paint(result.accounts);
        notice.textContent={create:'Account added.',update:'Account updated.',delete:'Account deleted.',restore:'Account restored.'}[action];
        notice.tabIndex=-1;
        notice.focus({preventScroll:true});
      }
    } catch (error) {
      notice.setAttribute('role','alert');
      notice.textContent=error.message;
    } finally {
      delete form.dataset.saving;
      buttons.forEach(button=>{button.disabled=false;});
    }
  });
}
