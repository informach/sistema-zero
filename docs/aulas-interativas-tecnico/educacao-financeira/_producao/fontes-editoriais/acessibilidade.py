"""Acabamento sem alterar dados, cálculos, identidade ou a fonte principal."""
import html,re

def css_fonts(css):
    faces=[]
    def reserve(match):faces.append(match[0]);return 'SZ_FONT_FACE_'+str(len(faces)-1)
    css=re.sub(r'@font-face\s*\{[^}]*\}',reserve,css,flags=re.S)
    css=re.sub(r"((?:font|font-family)\s*:[^;{}]*?(?:'Baloo 2'|\"Baloo 2\"|'Nunito'|\"Nunito\"|\bNunito))(\s*[;}])",r'\1, sans-serif\2',css)
    for i,face in enumerate(faces):css=css.replace('SZ_FONT_FACE_'+str(i),face)
    return css

def finish_html(document):
    def chunk(source):
        source=re.sub(r'(<style\b[^>]*>)(.*?)(</style>)',lambda m:m[1]+css_fonts(m[2])+m[3],source,flags=re.S|re.I)
        source=re.sub(r'<button\b(?![^>]*\btype\s*=)', '<button type="button"',source,flags=re.I)
        def title(match):
            tag=match[1]
            if re.search(r'aria-hidden\s*=\s*[\"\x27]true',tag,re.I):return tag
            label=re.search(r'aria-label\s*=\s*"([^"]+)"',tag,re.I)
            return tag+'<title>'+html.escape(html.unescape(label[1]) if label else 'Ilustração de apoio')+'</title>'
        return re.sub(r'(<svg\b[^>]*>)(?!\s*<title(?:\s|>))',title,source,flags=re.I)
    parts=re.split(r'(<script\b[^>]*>.*?</script\s*>)',document,flags=re.S|re.I)
    return ''.join(part if re.match(r'<script\b',part,re.I) else chunk(part) for part in parts)
