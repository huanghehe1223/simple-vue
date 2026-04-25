import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('mock_report_generate.json', 'utf8'));
const userId = 1777037881692;

const records = (Array.isArray(raw) ? raw : [])
  .slice()
  .sort((a, b) => {
    const ta = new Date(a?.created_at || 0).getTime();
    const tb = new Date(b?.created_at || 0).getTime();
    return tb - ta; // latest first
  })
  .map((item, idx) => ({
    report_id: 1777037883692000 + idx + 1,
    user_id: userId,
    image_url: item?.image_url || '',
    output_report: item?.output_report || '',
    created_at: item?.created_at || '',
  }));

fs.writeFileSync('mock_report_records.json', JSON.stringify(records, null, 2), 'utf8');
console.log('done:', records.length, records[0]?.created_at, records.at(-1)?.created_at);
