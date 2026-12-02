---
layout: page
title: Canciones favoritas
description: Estas son las 100 canciones que me han gustado recientemente.
image: /assets/images/logo.png
tags: [music, música, favorite-songs, favorite-tracks, loved-songs, loved-tracks, canciones-favoritas, listenbrainz, last.fm]
permalink: /music/loved-tracks/
---

<div class="card last-updated my-3 text-center">
<div class="card-body rounded">
#### <code>Última actualización:</code> <span id="last-updated-at">Cargando...</span>
</div>
</div>

<p class="text-center">{{ page.description }}</p>

<ul class="list-inline mb-2 text-center">
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="/music/">
          <i class="fa-solid fa-headphones"></i> Qué estoy escuchando
        </a>
    </li>
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="/music/crucial-tracks/">
          <i class="fa-solid fa-record-vinyl"></i> Crucial Tracks
        </a>
    </li>
</ul>

<ul class="list-inline mb-4 text-center">
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="https://music.apple.com/mx/playlist/canciones-favoritas-p%C3%BAblica/pl.u-84rjIN8L7V3?l=en" target="_blank" rel="noopener noreferrer">
          <i class="fa-brands fa-apple"></i> Escuchar este playlist en Apple Music
        </a>
    </li>
    <li class="list-inline-item">
        <a class="btn btn-primary btn-sm" href="{{ site.loved_tracks_feed }}" rel="me noopener">
          <i class="fa-solid fa-rss"></i> Suscribirse
        </a>
    </li>
</ul>

<ul id="loved-tracks" class="list-unstyled"></ul>
