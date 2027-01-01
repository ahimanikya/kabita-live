"""Render the adopted policy suite in Our Story; all supplied copy is escaped."""
import json
from datetime import date
from html import escape

def apply_editorial_policies(root):
    data=json.loads((root/'data/editorial-policies.json').read_text())
    sections=[]
    for item in data['sections']:
        sections.append('<details id="policy-'+escape(item['id'],quote=True)+'"><summary>'+escape(item['title'])+'</summary><div class="colophon-details">'+''.join('<p>'+escape(p)+'</p>' for p in item['paragraphs'])+'</div></details>')
    updated = date.fromisoformat(data['updatedDate']).strftime('%d %B %Y').lstrip('0')
    rate = escape(data['honorarium']).replace('₹500', '<strong>₹500</strong>')
    honorarium = ('<section id="honorarium" aria-labelledby="honorarium-title">'
                  '<h2 id="honorarium-title">Contributor honorarium</h2><p>' + rate + '</p></section>')
    block='<details id="editorial-policies"><summary id="editorial-policies-title">Editorial policies</summary><p>Updated '+updated+'</p>'+''.join(sections)+'</details>'
    block=block.replace('<summary>Submitting to Kabita Live</summary>', '<summary>Submitting to Kabita Live</summary><p><a href="#honorarium">Contributor honorarium</a></p>', 1)
    page=root/'about.html';html=page.read_text()
    if 'id="editorial-policies"' not in html:
        marker='<details class="story-design-details" id="design"'
        if marker not in html:raise ValueError('Our Story design section is missing; policy placement unavailable')
        heading='<section class="story-more">'
        if heading not in html:raise ValueError('Missing Behind the magazine section')
        html=html.replace(heading,honorarium+heading,1).replace(marker,block+marker,1)
    page.write_text(html)
