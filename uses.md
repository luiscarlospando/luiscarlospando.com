---
layout: page
title: Uses
description: Este es el stack de apps que uso en mi día a día. Disfruto descubrir y probar apps nuevas, así que si tienes recomendaciones, por favor adelante.
image: /assets/images/logo.png
tags: [uses, apps, favorite-apps, apps-favoritas, macos, ios]
permalink: /uses/
last-modified-at: <span id="last-updated-at">2026-12-29 23:12:00</span>
---

<div class="card last-updated my-3 text-center">
<div class="card-body rounded">
#### <code>Última actualización:</code> {{ page.last-modified-at }}
</div>
</div>

<p class="text-center">Este es el stack de apps que uso en mi día a día, me gusta mucho descubrir y probar apps interesantes, así que si tienes sugerencias, [por favor adelante][1].</p>

{::nomarkdown}
<dl class="row">
{% assign apps = site.data.uses | sort_natural: "nombre" %}
{% for app in apps %}
{% assign slug = app.nombre | slugify: "latin" %}
    <dt id="{{ app.id | default: slug }}" class="col-3 col-lg-2 text-right">
        <a class="btn-app-icon" {% if app.link %}href="{{ app.link | escape }}" target="_blank" rel="noreferrer noopener"{% else %}href="javascript:void(0)"{% endif %}>
            <img src="/assets/images/uses/{{ app.icono }}" alt="{{ app.nombre | escape }}" class="app-icon enlarge-transition rounded img-fluid" loading="lazy">
        </a>
    </dt>
    <dd class="col-9 col-lg-9 mb-4">
        <h3 class="d-inline-block">{{ app.nombre | escape }}</h3>
        <ul class="list-inline d-inline-block my-0 ml-2">
            {% for plataforma in app.plataformas %}
            <li class="list-inline-item"><span class="badge badge-primary">{{ plataforma }}</span></li>
            {% endfor %}
            {% if app.referido %}
            <li class="list-inline-item"><span class="badge badge-light">Link referido</span></li>
            {% endif %}
        </ul>
        {{ app.texto | markdownify | replace: '<a href="http', '<a target="_blank" rel="noreferrer noopener" href="http' }}
        {% if app.link %}
        <a class="btn btn-primary" href="{{ app.link | escape }}" target="_blank" rel="noreferrer noopener">
            <i class="fa-solid {% if app.boton %}fa-user-plus{% else %}fa-download{% endif %}"></i> {{ app.boton | default: "Descargar" }}
        </a>
        {% endif %}
    </dd>
{% endfor %}
</dl>
{:/nomarkdown}

[1]: /contact/
