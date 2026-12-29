"""Leitura de texto visível dos HTML, sem executar código nem depender de rede."""
from html.parser import HTMLParser

class Reader(HTMLParser):
    def __init__(self):
        super().__init__()
        self.sections={}; self.current=[]; self.skip=0; self.words=[]

    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if tag in ('script','style'): self.skip+=1
        if tag=='section':
            self.current.append(attrs.get('id'))
            if attrs.get('id'): self.sections[attrs['id']]=[]

    def handle_endtag(self,tag):
        if tag in ('script','style'): self.skip-=1
        if tag=='section' and self.current: self.current.pop()

    def handle_data(self,data):
        if self.skip: return
        self.words.append(data)
        for key in self.current:
            if key: self.sections[key].append(data)

    def section(self,key):
        return ' '.join(self.sections[key])
