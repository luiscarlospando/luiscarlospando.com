---
layout: page
title: Mis cosas favoritas
description: Mis cosas favoritas, de una en una y sin ningún orden en particular.
image: /assets/images/logo.png
tags: [favorites, favorite-things, favoritos, cosas-favoritas]
permalink: /favoritos/
last-modified-at: <span id="last-updated-at">2026-12-29 22:50:00</span>
---

<div class="card last-updated my-3 text-center">
<div class="card-body rounded">
#### <code>Última actualización:</code> {{ page.last-modified-at }}
</div>
</div>

<p class="text-center">{{ page.description }}</p>

<div id="favoritos" class="favoritos" hidden>
<p class="favoritos-frase" aria-live="off"></p>
<div>
<button type="button" class="btn btn-primary" data-accion="anterior" aria-label="Anterior"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i></button>
<button type="button" class="btn btn-primary" data-accion="pausa" aria-label="Pausar"><i class="fa-solid fa-pause" aria-hidden="true"></i></button>
<button type="button" class="btn btn-primary" data-accion="siguiente" aria-label="Siguiente"><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button>
</div>
</div>

<noscript><style>#favoritos-lista { display: block !important; }</style></noscript>

<ul id="favoritos-lista" hidden>
{% for favorito in site.data.favoritos %}<li>{{ favorito.frase | escape }} <strong>{{ favorito.cosa | escape }}</strong></li>
{% endfor %}</ul>

---

*Esta página está inspirada en [My Favorite Thing][1]{:rel="noopener" target="_blank"} de mi amigo [Axel][3]{:rel="noopener" target="_blank"}. También puedes checar mi [Top 4][2].*

[1]: https://mft.axel.mx/
[2]: {{ site.url }}/top4/
[3]: https://axel.mx/
