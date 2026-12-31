import {validateArtwork} from './editor-preparation.mjs';

const types = ['image/jpeg', 'image/png', 'image/webp'];
const element = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};

// No durable download links. Release object URLs even on navigation or a bad file.
async function decode(file, alt) {
  if (!types.includes(file.type) || !file.size || file.size > 5242880)
    throw Error('Choose a JPEG, PNG or WebP file up to 5 MB.');
  const img = element('img');
  img.alt = alt;
  img.className = 'proof-artwork';
  const url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw Error();
    img.width = img.naturalWidth;
    img.height = img.naturalHeight;
    return img;
  } catch {
    throw Error('This image could not be decoded. Choose another file.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function showImage(root, artwork, blob, active = () => true) {
  if (!artwork || !active()) return;
  const figure = element('figure');
  figure.className = 'studio-image';
  const status = element('figcaption', 'Loading image…');
  status.setAttribute('role', 'status');
  figure.append(status);
  root.append(figure);
  const live = () => figure.isConnected && active();
  try {
    const data = validateArtwork(artwork);
    const file = await blob(data);
    if (!live()) return;
    if (file.size !== data.size || file.type !== data.type) throw Error();
    const img = await decode(file, data.alt);
    if (!live()) return;
    status.textContent = data.credit;
    figure.prepend(img);
  } catch {
    if (live()) status.textContent = 'Image unavailable. Try reopening this draft.';
  }
}

let sequence = 0;
export function editImage(root, {month, id, artwork, upload, blob, active = () => true, onChange, label = 'Image'}) {
  const group = element('fieldset');
  group.className = 'studio-image';
  const preview = element('div'), status = element('p');
  status.id = 'studio-image-status-' + ++sequence;
  status.setAttribute('role', 'status');
  group.append(element('legend', label), preview);
  const field = (name, type) => {
    const wrap = element('label');
    const input = element(type === 'textarea' ? 'textarea' : 'input');
    if (type !== 'textarea') input.type = type;
    input.id = status.id + '-' + type;
    wrap.htmlFor = input.id;
    if (type === 'checkbox') {
      wrap.className = 'choice';
      wrap.append(input, document.createTextNode(name));
    } else wrap.append(document.createTextNode(name), input);
    group.append(wrap);
    input.oninput = () => {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-errormessage');
    };
    return input;
  };
  const file = field('Choose image or replacement · JPEG, PNG or WebP up to 5 MB', 'file');
  file.accept = types.join(',');
  const alt = field('Image description (alt text)', 'textarea');
  alt.maxLength = 500;
  const credit = field('Image credit', 'text');
  credit.maxLength = 300;
  const permission = field('I have permission to use this image.', 'checkbox');
  const apply = element('button'), cancel = element('button', artwork ? 'Cancel replacement' : 'Cancel selection'), remove = element('button', 'Remove image');
  for (const button of [apply, cancel, remove]) button.type = 'button';
  group.append(apply, cancel, remove, status);
  root.append(group);

  let current = artwork, pending = null, version = 0, busy = false;
  const live = () => group.isConnected && active();
  function reset(message) {
    version++;
    cancel.textContent = current ? 'Cancel replacement' : 'Cancel selection';
    pending = null;
    file.value = '';
    preview.replaceChildren();
    if (current) void showImage(preview, current, blob, live);
    alt.value = current?.alt || '';
    credit.value = current?.credit || '';
    permission.checked = !!current?.permission;
    for (const input of [file, alt, credit, permission]) input.oninput();
    apply.textContent = current ? 'Update image details' : 'Add image';
    apply.disabled = false;
    remove.hidden = !current;
    cancel.hidden = true;
    status.textContent = message;
  }
  reset(current ? 'Image attached to this draft.' : 'No image attached.');
  file.onchange = async () => {
    if (!live() || busy) return;
    const chosen = file.files[0];
    if (!chosen) return;
    file.oninput();
    const ticket = ++version;
    pending = null;
    permission.checked = false;
    apply.disabled = true;
    cancel.hidden = false;
    remove.hidden = true;
    status.textContent = 'Checking image…';
    try {
      const img = await decode(chosen, 'New image preview');
      if (!live() || version !== ticket) return;
      pending = chosen;
      preview.replaceChildren(img);
      apply.textContent = current ? 'Replace image' : 'Add image';
      apply.disabled = false;
      status.textContent = img.naturalWidth + ' × ' + img.naturalHeight + ' pixels. Select “' + apply.textContent + '” to attach it to the draft.';
    } catch (error) {
      if (!live() || version !== ticket) return;
      const description = alt.value, attribution = credit.value;
      reset(error.message);
      alt.value = description;
      credit.value = attribution;
      invalid(file, error.message);
    }
  };
  cancel.onclick = () => {
    if (!live() || busy) return;
    reset('File selection cancelled.');
    file.focus();
  };
  function invalid(input, message) {
    status.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-errormessage', status.id);
    input.focus();
  }
  async function commit(removing) {
    if (busy || !live() || apply.disabled) return;
    if (!removing) {
      if (!pending && !current) return invalid(file, 'Choose an image first.');
      if (!alt.value.trim()) return invalid(alt, 'Describe the image for readers who cannot see it.');
      if (!credit.value.trim()) return invalid(credit, 'Enter the image credit.');
      if (!permission.checked) return invalid(permission, 'Confirm permission to use this image.');
    }
    busy = group.disabled = true;
    const ticket = ++version;
    try {
      let next = null;
      if (!removing) {
        const details = {credit:credit.value.trim(), alt:alt.value.trim()};
        if (pending) {
          status.textContent = 'Uploading image…';
          const saved = await upload(month, id, pending, details.credit, details.alt);
          if (!live() || version !== ticket) return;
          next = validateArtwork(saved);
          if (!next.path.startsWith('editor-artwork/' + month + '/' + id + '/') ||
              next.size !== pending.size || next.type !== pending.type) throw Error();
        } else next = validateArtwork({...current, ...details});
      }
      if (!live() || version !== ticket) return;
      onChange(next);
      if (!live()) return;
      current = next;
      reset(next ? 'Image updated in this draft.' : 'Image removed from this draft.');
    } catch {
      if (live()) status.textContent = 'Image could not be updated. Check the file and try again.';
    } finally {
      busy = group.disabled = false;
      if (live()) (removing ? file : apply).focus();
    }
  }
  apply.onclick = () => commit(false);
  remove.onclick = () => { if (current && !remove.hidden) return commit(true); };
  return group;
}
