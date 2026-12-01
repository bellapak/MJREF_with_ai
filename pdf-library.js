const PDF_FOLDER_ID = '1enXAfdgI_PEjMKf1vwV8poeIbAHkDEEB';
const PDF_API = 'https://www.googleapis.com/drive/v3/files';
const PDF_METADATA_FIELDS = 'id,name,description,createdTime,appProperties';
const PDF_TAG_PROPERTY = 'mjrefPdfTag';
const pdfDate = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });
let pdfFiles = [];
let pdfLoading = false;
let pdfSaving = false;
let pdfEditingFile = null;
let pdfSelectedFile = null;

function pdfNode(tag, content, className) {
  const element = document.createElement(tag);
  if (content) element.textContent = content;
  if (className) element.className = className;
  return element;
}

function pdfFileTitle(file) {
  return file.name.replace(/\.pdf$/i, '');
}

function splitPdfTitle(title) {
  const separator = title.indexOf('_');
  if (separator <= 0) return { title, tag: '' };
  const tag = title.slice(0, separator).trim();
  const cleanTitle = title.slice(separator + 1).trim();
  return tag && cleanTitle ? { title: cleanTitle, tag } : { title, tag: '' };
}

function pdfFileDetails(file) {
  const title = pdfFileTitle(file);
  const stored = file.appProperties?.[PDF_TAG_PROPERTY];
  if (typeof stored === 'string') {
    try {
      const tag = JSON.parse(stored);
      if (typeof tag === 'string') return { title, tag };
    } catch { /* Ignore malformed metadata and read the original filename. */ }
  }
  return splitPdfTitle(title);
}

function pdfTagOptions() {
  const tags = new Set(pdfFiles.map(file => pdfFileDetails(file).tag).filter(Boolean));
  return [...tags].sort((a, b) => a.localeCompare(b, 'ko-KR'));
}

function syncPdfTagFilter() {
  const filter = $('pdf-tag-filter');
  const current = filter.value;
  filter.replaceChildren(new Option('전체 태그', ''), new Option('태그 없음', 'untagged'));
  for (const tag of pdfTagOptions()) filter.add(new Option(tag, 'tag:' + tag));
  if ([...filter.options].some(option => option.value === current)) filter.value = current;
}

function togglePdfTagInput() {
  const adding = $('pdf-tag').value === 'new';
  $('pdf-new-tag-field').hidden = !adding;
  $('pdf-new-tag').disabled = !adding;
  $('pdf-new-tag').required = adding;
}

function setPdfFormTag(tag) {
  const select = $('pdf-tag');
  const tags = pdfTagOptions();
  if (tag && !tags.includes(tag)) tags.push(tag);
  select.replaceChildren(new Option('태그 없음', ''));
  for (const value of tags) select.add(new Option(value, 'tag:' + value));
  select.add(new Option('+ 새 태그 추가', 'new'));
  select.value = tag ? 'tag:' + tag : '';
  $('pdf-new-tag').value = '';
  togglePdfTagInput();
}

function renderPdfLibrary() {
  const query = $('pdf-search').value.trim().toLocaleLowerCase('ko-KR');
  syncPdfTagFilter();
  const filter = $('pdf-tag-filter').value;
  const filtered = pdfFiles.map(file => ({ file, ...pdfFileDetails(file) })).filter(({ file, title, tag }) =>
    (!filter || filter === (tag ? 'tag:' + tag : 'untagged')) &&
    [title, tag, file.description || ''].some(value => value.toLocaleLowerCase('ko-KR').includes(query))
  );
  const results = $('pdf-results');
  results.replaceChildren();
  if (!filtered.length) {
    if (pdfFiles.length) results.append(pdfNode('p', '검색 결과가 없습니다.', 'pdf-empty'));
    return;
  }

  const table = pdfNode('table', '', 'pdf-table');
  const heading = table.createTHead().insertRow();
  for (const label of ['PDF 제목', '간단 설명', '업로드일']) {
    const cell = pdfNode('th', label);
    cell.scope = 'col';
    heading.append(cell);
  }
  const body = table.createTBody();
  for (const { file, title, tag } of filtered) {
    const row = body.insertRow();
    const link = pdfNode('a', title, 'pdf-file-link');
    link.href = 'https://drive.google.com/file/d/' + encodeURIComponent(file.id) + '/view';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const description = pdfNode('td', file.description || '', 'pdf-summary');
    const date = pdfNode('td', '', 'pdf-date');
    const dateActions = pdfNode('div', '', 'pdf-date-actions');
    const dateText = pdfNode('span', file.createdTime ? pdfDate.format(new Date(file.createdTime)) : '');
    const edit = pdfNode('button', '✎', 'pdf-edit');
    edit.type = 'button';
    edit.title = '태그·제목·설명 수정';
    edit.setAttribute('aria-label', title + ' 태그·제목·설명 수정');
    edit.onclick = () => openPdfForm(file);
    dateActions.append(dateText, edit);
    date.append(dateActions);
    const titleCell = pdfNode('td');
    const fileHeading = pdfNode('div', '', 'pdf-file-heading');
    if (tag) fileHeading.append(pdfNode('span', tag, 'pdf-tag-badge'));
    fileHeading.append(link);
    titleCell.append(fileHeading);
    row.append(titleCell, description, date);
  }
  results.append(table);
}

async function loadPdfLibrary({ authorize = false } = {}) {
  if (pdfLoading || pdfSaving) return;
  const status = $('pdf-status');
  if (!currentDriveToken() && !authorize) {
    pdfFiles = [];
    renderPdfLibrary();
    status.textContent = '새로고침을 눌러 Google Drive에 연결하세요.';
    return;
  }
  pdfLoading = true;
  $('pdf-refresh').disabled = true;
  status.textContent = 'PDF 목록을 불러오는 중…';
  try {
    if (!currentDriveToken()) await requestDriveToken();
    const folderQuery = new URLSearchParams({
      supportsAllDrives: 'true',
      fields: 'id,mimeType,capabilities(canAddChildren,canListChildren)',
    });
    const folder = await (await driveFetch(PDF_API + '/' + PDF_FOLDER_ID + '?' + folderQuery)).json();
    if (folder.mimeType !== 'application/vnd.google-apps.folder' || folder.capabilities?.canListChildren === false) {
      throw new Error('이 Google 계정으로 폴더를 열 수 없습니다.');
    }
    $('pdf-add').disabled = folder.capabilities?.canAddChildren === false;
    const query = new URLSearchParams({
      q: "'" + PDF_FOLDER_ID + "' in parents and trashed = false and mimeType = 'application/pdf'",
      fields: 'nextPageToken,incompleteSearch,files(' + PDF_METADATA_FIELDS + ')',
      includeItemsFromAllDrives: 'true',
      supportsAllDrives: 'true',
      orderBy: 'createdTime desc',
      pageSize: '100',
    });
    const files = [];
    do {
      const page = await (await driveFetch(PDF_API + '?' + query)).json();
      if (page.incompleteSearch) throw new Error('Drive 검색 결과가 일부만 반환됐습니다. 새로고침해 주세요.');
      files.push(...(page.files || []));
      if (!page.nextPageToken) break;
      query.set('pageToken', page.nextPageToken);
    } while (true);
    pdfFiles = files;
    renderPdfLibrary();
    status.textContent = files.length ? files.length + '개' : '폴더에 등록된 PDF가 없습니다.';
    if ($('pdf-add').disabled) status.textContent += ' · 업로드하려면 폴더 편집 권한이 필요합니다.';
  } catch (error) {
    pdfFiles = [];
    renderPdfLibrary();
    status.textContent = /HTTP (403|404)/.test(error.message)
      ? '폴더를 열 수 없습니다. 연결한 Google 계정에 이 폴더의 보기 권한이 있는지 확인해 주세요.'
      : error.message;
  } finally {
    pdfLoading = false;
    $('pdf-refresh').disabled = false;
  }
}

function openPdfForm(file = null) {
  if (pdfLoading || pdfSaving) return;
  pdfEditingFile = file;
  pdfSelectedFile = null;
  $('pdf-upload-form').reset();
  $('pdf-upload-status').textContent = '';
  $('pdf-selected-file').textContent = '';
  $('pdf-file-controls').hidden = Boolean(file);
  $('pdf-upload-title').textContent = file ? 'PDF 정보 수정' : 'PDF 올리기';
  $('pdf-submit').textContent = file ? '변경사항 저장' : 'Drive에 올리기';
  const details = file ? pdfFileDetails(file) : { title: '', tag: '' };
  setPdfFormTag(details.tag);
  $('pdf-name').value = details.title;
  if (file) $('pdf-description').value = file.description || '';
  $('pdf-upload-dialog').showModal();
}

function isPdfFile(file) {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

function selectPdfFile(file) {
  pdfSelectedFile = file;
  $('pdf-selected-file').textContent = file?.name || '';
  if (file) {
    const details = splitPdfTitle(pdfFileTitle(file));
    $('pdf-name').value = details.title;
    if (details.tag && !$('pdf-tag').value) setPdfFormTag(details.tag);
  }
  $('pdf-upload-status').textContent = '';
}

async function pastePdfFromClipboard() {
  const status = $('pdf-upload-status');
  const dialog = $('pdf-upload-dialog');
  try {
    const items = await navigator.clipboard.read();
    const item = items.find(entry => entry.types.includes('application/pdf'));
    if (item) {
      const blob = await item.getType('application/pdf');
      if (dialog.open && !pdfEditingFile && !pdfSaving) {
        $('pdf-file').value = '';
        selectPdfFile(new File([blob], '붙여넣은 PDF.pdf', { type: 'application/pdf' }));
      }
      return;
    }
  } catch {
    // Clipboard permissions and PDF formats vary by browser.
  }
  if (dialog.open && !pdfEditingFile && !pdfSaving) {
    status.textContent = 'PDF 파일을 복사한 뒤 이 창에서 Ctrl+V 또는 ⌘V를 눌러 보세요. 파일 선택으로도 추가할 수 있어요.';
  }
}

async function submitPdfForm(event) {
  event.preventDefault();
  if (pdfSaving) return;
  const editing = pdfEditingFile;
  const file = pdfSelectedFile;
  const title = $('pdf-name').value.trim().replace(/\.pdf$/i, '').trim();
  const description = $('pdf-description').value.trim();
  const status = $('pdf-upload-status');
  if (!title || (!editing && (!file || !isPdfFile(file)))) {
    status.textContent = editing ? '제목을 입력해 주세요.' : 'PDF 파일을 선택하고 제목을 입력해 주세요.';
    return;
  }
  const tagChoice = $('pdf-tag').value;
  const tag = tagChoice === 'new' ? $('pdf-new-tag').value.trim() : tagChoice.slice(4);
  if (tagChoice === 'new' && !tag) {
    status.textContent = '새 태그 이름을 입력해 주세요.';
    return;
  }
  const tagMetadata = JSON.stringify(tag);
  if (new TextEncoder().encode(PDF_TAG_PROPERTY + tagMetadata).length > 124) {
    status.textContent = '태그 이름이 너무 깁니다. 더 짧게 입력해 주세요.';
    return;
  }
  const appProperties = { [PDF_TAG_PROPERTY]: tagMetadata };
  pdfSaving = true;
  const controls = $('pdf-upload-form').querySelectorAll('input, textarea, button, select');
  controls.forEach(control => { control.disabled = true; });
  status.textContent = editing ? '변경사항을 저장하는 중…' : 'Drive에 PDF를 올리는 중…';
  try {
    if (!currentDriveToken()) await requestDriveToken();
    if (editing) {
      // Keep the original extension, and avoid sending a rename for description-only edits.
      const extension = editing.name.match(/\.pdf$/i)?.[0] || '';
      const metadata = { description, appProperties };
      if (title !== pdfFileTitle(editing)) metadata.name = title + extension;
      const query = new URLSearchParams({ supportsAllDrives: 'true', fields: PDF_METADATA_FIELDS });
      const saved = await (await driveFetch(PDF_API + '/' + encodeURIComponent(editing.id) + '?' + query, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(metadata),
      })).json();
      pdfFiles = pdfFiles.map(entry => entry.id === editing.id ? {
        ...entry, ...metadata, ...saved, description: saved.description ?? description,
        appProperties: { ...entry.appProperties, ...appProperties, ...saved.appProperties },
      } : entry);
    } else {
      if (!(await file.slice(0, 1024).text()).includes('%PDF-')) throw new Error('올바른 PDF 파일을 선택해 주세요.');
      const name = title + '.pdf';
      const uploaded = await uploadBlobToDrive(file, name, 'application/pdf', PDF_FOLDER_ID, description, appProperties);
      const entry = { ...uploaded, name: uploaded.name || name, description: uploaded.description ?? description };
      entry.appProperties = { ...appProperties, ...uploaded.appProperties };
      $('pdf-tag-filter').value = '';
      pdfFiles = [entry, ...pdfFiles.filter(existing => existing.id !== entry.id)];
      $('pdf-search').value = '';
    }
    renderPdfLibrary();
    $('pdf-status').textContent = editing ? 'PDF 정보를 수정했습니다.' : 'PDF를 Drive에 올렸습니다.';
    $('pdf-upload-dialog').close();
  } catch (error) {
    status.textContent = /HTTP (403|404)/.test(error.message)
      ? (editing ? '이 PDF의 정보를 수정하려면 Drive 편집 권한이 필요합니다.' : '업로드하려면 연결한 Google 계정에 이 폴더의 편집 권한이 필요합니다.')
      : error.message;
  } finally {
    pdfSaving = false;
    controls.forEach(control => { control.disabled = false; });
    togglePdfTagInput();
  }
}

$('pdf-search').oninput = renderPdfLibrary;
$('pdf-tag-filter').onchange = renderPdfLibrary;
$('pdf-tag').onchange = () => {
  togglePdfTagInput();
  if (!$('pdf-new-tag').disabled) $('pdf-new-tag').focus();
};
$('pdf-refresh').onclick = () => loadPdfLibrary({ authorize: true });
$('pdf-add').onclick = () => openPdfForm();
$('pdf-file').onchange = () => selectPdfFile($('pdf-file').files[0] || null);
$('pdf-paste').onclick = pastePdfFromClipboard;
window.addEventListener('paste', event => {
  const dialog = $('pdf-upload-dialog');
  if (!dialog.open) return;
  const file = [...(event.clipboardData?.files || [])].find(isPdfFile);
  if (!file && event.target.matches?.('input[type="text"], textarea')) return;
  event.stopPropagation();
  if (pdfEditingFile || pdfSaving) return;
  event.preventDefault();
  if (file) {
    $('pdf-file').value = '';
    selectPdfFile(file);
  } else {
    $('pdf-upload-status').textContent = '클립보드에서 PDF 파일을 찾지 못했어요. 파일 선택으로 추가할 수 있어요.';
  }
}, true);
$('pdf-cancel').onclick = () => $('pdf-upload-dialog').close();
$('pdf-upload-dialog').oncancel = event => { if (pdfSaving) event.preventDefault(); };
$('pdf-upload-form').onsubmit = submitPdfForm;
