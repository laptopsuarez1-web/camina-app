-- Filtro de malas palabras reforzado (reemplaza la lógica de 0092/0137). Sigue siendo del SERVIDOR: los triggers de
-- 0092 (chat de grupo, perfil, grupos, desafíos) y 0100 (comercios) llaman a texto_ofensivo(), así que no se salta desde la app.
-- Mejoras: lista ampliada (sexo, insultos, amenazas), y detecta puntos/guiones/asteriscos dentro de la palabra ("Pu.to"),
-- letras separadas por espacios ("p u t a"), mayúsculas, tildes, letras repetidas y números/símbolos por letras (p0t4, put@).

-- Palabras sueltas, tal como se escriben normalmente (se normalizan al comparar).
create or replace function _malas_palabras_lista() returns text[] as $f$
  select array_agg(distinct _texto_normalizado(x)) from unnest(array[
    -- groserías e insultos
    'puta','putas','puto','putos','putita','putito','puton','putona','hdp','mierda','mierdas','verga','vergas','pinga','pija','pijas',
    'chucha','cojudo','cojuda','cojudos','maricon','maricones','marica','maricas','joto','jotos','culero','culera','culeao','culiao',
    'pendejo','pendeja','pendejos','pelotudo','pelotuda','boludo','cabron','cabrona','cabrones','chingada','chingar','chingas',
    'imbecil','imbeciles','idiota','idiotas','estupido','estupida','tonto','tonta','tontos','tontas','baboso','babosa','retrasado','retrasada',
    'mrd','ctm','ptm','hijueputa','gilipollas','conchudo','conchuda','huevon','weon','webon','careverga','gonorrea','malparido','malparida',
    'maldito','maldita','malditos','alcahuete','alcahueta','zorra','zorras','culo','culos','mamon','mamona','pajero','pajera',
    'asqueroso','asquerosa','basuras','muerete','suicidate','castrillo','castrillos','tito','titos',
    -- más groserías graves de Bolivia y Latinoamérica
    'pichula','pichulas','pichulo','mongolico','mongolica','mongolo','subnormal','retardado','retardada','sudaca','negrata','nigga','nigger',
    'mamaverga','verguero','vergazo','pajeros','guevon','guebon','conchesumare','conchasumadre','conchetumare','hijoeperra',
    -- sexo
    'sexo','sex','sexy','sexual','sexuales','porno','xxx','follar','coger','cojer','cogerte','cogerla','cogerlo','cogete','cogeme',
    'chupala','chupalo','chupame','chupamela','masturbar','masturbarse','masturbacion','dedear','dedeame','dedearte',
    'pene','penes','vagina','vaginas','tetas','teta','nalgas','orgasmo','semen','erecion','violar','violarte','violador','violacion','anal'
  ]) x;
$f$ language sql stable;

-- Palabras o frases que se bloquean aunque estén pegadas o con signos en medio (ya normalizadas, sin espacios ni letras repetidas).
create or replace function _malas_frases_regex() returns text as $f$
  select '(hijodeputa|hijueputa|hijaeputa|putamadre|conchatumadre|conchetumadre|malparid|chupamela|chupapija|mamaguev|comemierd|carechimba|castrill?o|'
      || 'tevoyamatar|voyamatarte|tematare|tematar|tematoa|tevoyamatar|tevoyapegar|tevoyaviolar|teviolar|ojalatemueras|ojalatemueran|'
      || 'lamemelasbolas|lamelasbolas|lamebolas|lamemelospies|chupamelasbolas|mierda|sexoanal|sexooral|quierescoger|vamosacoger|hijodeperra|chingatumadre|tevoyaquebrar|tevoyaacabar|tevoyadisparar|tedisparo|tevoyaculiar|partirlacara|quebrarlacara|conchesumare|conchasumadre|hijoeperra)';
$f$ language sql immutable;

-- Palabras tal como se escribe ("Pu.to", "p-u-t-a", "p u t a"): sin signos dentro de cada palabra y juntando las letras sueltas.
create or replace function _palabras_pegadas(p text) returns text[] as $f$
declare
  base text := translate(lower(coalesce(p, '')), 'áàäâéèëêíìïîóòöôúùüûñ01345@$7', 'aaaaeeeeiiiioooouuuunoieasast');
  partes text[] := regexp_split_to_array(trim(base), '\s+');
  res text[] := '{}';
  cola text := '';
  w text;
begin
  foreach w in array partes loop
    w := regexp_replace(regexp_replace(w, '[^a-z]', '', 'g'), '([a-z])\1+', '\1', 'g');
    if length(w) = 1 then
      cola := cola || w;
    else
      if cola <> '' then res := res || cola; cola := ''; end if;
      if w <> '' then res := res || w; end if;
    end if;
  end loop;
  if cola <> '' then res := res || cola; end if;
  return res;
end;
$f$ language plpgsql immutable;

create or replace function _palabra_mala(w text) returns boolean as $f$
  select w = any (_malas_palabras_lista())
      or w ~ '^(put[aoi]s?$|puteri|putead|hijueput|vergaz|vergud|cojud|mariconz|pendejad|pelotud|culer[oa]|mierdos|cabronaz|chingad|chingon|follad|pornogr|masturb|sexo|sexu|tonteri|idiotez|imbecilid)';
$f$ language sql stable;

create or replace function texto_ofensivo(p text) returns boolean as $f$
declare
  t text := _texto_normalizado(p);
  junto text := regexp_replace(_texto_normalizado(p), ' ', '', 'g');
  w text;
begin
  if t = '' then return false; end if;
  if junto ~ _malas_frases_regex() then return true; end if;
  -- Palabras separadas por cualquier signo ("hola,puta").
  foreach w in array regexp_split_to_array(trim(t), ' ') loop
    if _palabra_mala(w) then return true; end if;
  end loop;
  -- Palabras con signos adentro o letras sueltas ("Pu.to", "p u t a").
  foreach w in array _palabras_pegadas(p) loop
    if _palabra_mala(w) then return true; end if;
  end loop;
  return false;
end;
$f$ language plpgsql stable;

alter function texto_ofensivo(text) security definer;
alter function texto_ofensivo(text) set search_path = public;
revoke execute on function _malas_palabras_lista(), _malas_frases_regex(), _palabras_pegadas(text), _palabra_mala(text) from public, anon, authenticated;
revoke execute on function texto_ofensivo(text) from public, anon;
grant execute on function texto_ofensivo(text) to authenticated;
