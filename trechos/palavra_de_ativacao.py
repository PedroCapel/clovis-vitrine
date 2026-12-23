"""Trecho do Clovis: percebe o nome "Clovis" em uma frase transcrita.

O reconhecimento offline erra o nome com frequência ("clovys", "glovis"...),
por isso a busca ignora acentos e aceita as variações mais comuns.
"""
import re
import unicodedata


def sem_acento(s: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn").lower()


NOME = re.compile(r"\b(clov[iy]s|clovi|clovs|cloves|glovis|clobis)\b")


def tira_nome(texto: str) -> str | None:
    """Se o texto contém o nome, devolve o que vem depois (pode ser ''). Senão, None."""
    t = sem_acento(texto)
    m = NOME.search(t)
    if not m:
        return None
    return texto[m.end():].strip(" ,.!?")


if __name__ == "__main__":
    for frase in ("Clovis, como está a bolsa hoje?", "Glóvis abre a agenda", "clóvis", "bom dia"):
        print(repr(frase), "->", repr(tira_nome(frase)))
