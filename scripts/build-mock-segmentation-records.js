import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('inference_upload_results.json', 'utf8'));
const userId = 1777037881692;

function formatAsPlus8(value) {
  const input = String(value || '').trim();
  const matched = input.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})/);
  if (matched) return `${matched[1]}+08:00`;
  return '';
}

const records = (Array.isArray(raw) ? raw : [])
  .slice()
  .sort((a, b) => {
    const ta = new Date(a?.created_at || 0).getTime();
    const tb = new Date(b?.created_at || 0).getTime();
    return tb - ta; // latest first
  })
  .map((item, idx) => ({
    segmentation_id: 1777037882692000 + idx + 1,
    user_id: userId,
    image_url: item?.image_url || '',
    output_url: item?.output_url || '',
    created_at: formatAsPlus8(item?.created_at),
  }));

fs.writeFileSync('mock_segmentation_records.json', JSON.stringify(records, null, 2), 'utf8');
console.log('done:', records.length, records[0]?.created_at, records.at(-1)?.created_at);
