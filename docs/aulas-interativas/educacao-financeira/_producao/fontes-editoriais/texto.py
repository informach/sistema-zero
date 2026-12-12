"""Normalização só de prosa; identificadores, números e expressões não são alterados."""
import re
LETTERS='A-Za-zÀ-ÖØ-öø-ÿ'

def clean(value):
    if not isinstance(value,str):return value
    value=re.sub(r'(?<=['+LETTERS+r'])(?=\d)', ' ',value)
    value=re.sub(r'(?<=\d)(?=['+LETTERS+r'])', ' ',value)
    value=re.sub(r'(?<=%)(?=['+LETTERS+r'])', ' ',value)
    value=re.sub(r'\bB\s*3\b','B3',value)
    value=re.sub(r'(?<=['+LETTERS+r'])(?=R\$)', ' ',value)
    value=re.sub(r'\?{2,}', '?',value)
    return value
