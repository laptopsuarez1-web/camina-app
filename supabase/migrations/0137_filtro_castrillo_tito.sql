-- Se agregan "Castrillo" y "Tito" al filtro de palabras del chat (se toman como insulto). Mismo filtro de 0092:
-- ya cubre mayúsculas, tildes, letras repetidas y símbolos. "Castrillo" también se bloquea con letras separadas.

create or replace function texto_ofensivo(p text) returns boolean as $f$
declare
  t text := _texto_normalizado(p);
  junto text := replace(_texto_normalizado(p), ' ', '');
  w text;
begin
  if t = '' then return false; end if;
  -- Frases o palabras que se escriben juntas o separadas con espacios/puntos ("h i j o d e p u t a").
  if junto ~ '(hijodeputa|hijueputa|hijaeputa|putamadre|conchatumadre|conchetumadre|malparid|chupamela|chupapija|mamaguev|comemierd|carechimba|castrill?o)' then
    return true;
  end if;
  foreach w in array regexp_split_to_array(trim(t), ' ') loop
    -- Palabras exactas (ya normalizadas: sin tildes y sin letras repetidas).
    if w = any (array['puta','putas','puto','putos','putita','putito','hdp','mierda','mierdas','verga','vergas','pinga','pija','pijas',
                      'chucha','cojudo','cojuda','cojudos','maricon','maricones','marica','maricas','joto','jotos','culero','culera',
                      'pendejo','pendeja','pendejos','pelotudo','pelotuda','cabron','cabrona','cabrones','chingada','chingar','chingas',
                      'follar','porno','xxx','imbecil','imbeciles',
                      'mrd','ctm','ptm','hijueputa','gilipollas','conchudo','conchuda','huevon','weon','webon','careverga',
                      'puton','putona','castrilo','castrilos','tito','titos']) then
      return true;
    end if;
    -- Raíces que no aparecen dentro de palabras normales.
    if w ~ '^(put[aoi]s?$|puteri|putead|hijueput|vergaz|vergud|cojud|mariconz|pendejad|pelotud|culer[oa]|mierdos|cabronaz|chingad|chingon|follad|pornogr)' then
      return true;
    end if;
  end loop;
  return false;
end;
$f$ language plpgsql immutable;
