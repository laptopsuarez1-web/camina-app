import { useCallback, useRef, useState } from 'react';

import { PULL_SCROLL } from '@/store/useRefreshStore';
import { PullBaifo } from '@/components/ui/PullBaifo';
import { usePullToRefresh } from '@/hooks/usePullToRefresh';
import { Image } from 'expo-image';
import { EmptyState } from '@/components/ui/EmptyState';
import { View, ScrollView, Alert } from 'react-native';
import { KeyboardSafe } from '@/components/ui/KeyboardSafe';
import { Text, TextInput } from '@/components/ui/Text';
import { Press } from '@/components/ui/Press';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { trackScreen } from '@/lib/analytics';
import { LinearGradient } from 'expo-linear-gradient';
import { groupGradient } from '@/lib/group-look';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { Plus, Users, ChevronRight, Hash, IconBubble } from '@/components/icons';
import { Spinner } from '@/components/ui/Spinner';
import { useMyGroupsWeek } from '@/hooks/useMyGroupsWeek';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/useAuthStore';
import { useGroups } from '@/hooks/useGroups';
import { useGroupInvites, useGroupInviteActions, useFriendRequests } from '@/hooks/useFriends';
import { colors } from '@/theme/tokens';
import { useThemeColors } from '@/theme/useThemeColors';
import { HeaderLight } from '@/components/ui/HeaderLight';
import { Glass } from '@/components/ui/Glass';
import { TreeChip } from '@/components/season/GroupTree';
import { useChristmas, useMyGroupTrees } from '@/hooks/useSeason';
import { Skeleton, SkeletonGroup } from '@/components/ui/Skeleton';
import { typo } from '@/theme/type';
import { ScreenTitle } from '@/components/ui/ScreenTitle';
import { Segmented } from '@/components/ui/Segmented';
import { RankingBody } from '@/components/comunidad/RankingBody';
import { AmigosBody } from '@/components/comunidad/AmigosBody';
import { AvatarImage } from '@/components/ui/AvatarImage';
import { useTabBarSpace } from '@/components/ui/GlassTabBar';
import { friendlyServerError } from '@/lib/errors';

type Seg = 'grupos' | 'ranking' | 'amigos';
const isSeg = (v: unknown): v is Seg => v === 'grupos' || v === 'ranking' || v === 'amigos';

// Pestaña Comunidad: tus grupos, el ranking semanal y tus amigos, en tres solapas.
export default function GruposScreen() {
  const pull = usePullToRefresh();
  const tabSpace = useTabBarSpace();
  const { dark } = useThemeColors();
  const { data: groups, isLoading, isError, refetch } = useGroups();
  const userId = useAuthStore((s) => s.session?.user.id);
  const queryClient = useQueryClient();
  const [code, setCode] = useState('');
  const { data: friendRequests } = useFriendRequests();
  // Se puede llegar con la solapa pedida (?ver=ranking o ?ver=amigos); si la persona toca otra, manda su elección.
  const params = useLocalSearchParams<{ ver?: string; vista?: string }>();
  const [picked, setPicked] = useState<{ from: string | undefined; seg: Seg } | null>(null);
  const seg: Seg = picked && picked.from === params.ver ? picked.seg : isSeg(params.ver) ? params.ver : 'grupos';
  const setSeg = (k: Seg) => setPicked({ from: params.ver, seg: k });
  // Medición de uso: cada solapa (Grupos, Ranking, Amigos) se cuenta como pantalla, también al volver a la pestaña.
  useFocusEffect(
    useCallback(() => {
      trackScreen(`comunidad/${seg}`);
    }, [seg])
  );
  const pendingFriends = (friendRequests ?? []).length;
  const { data: invites } = useGroupInvites();
  const { accept, decline } = useGroupInviteActions();

  function answerInvite(groupId: string, yes: boolean) {
    if (yes) {
      accept.mutate(groupId, {
        onSuccess: (id) => id && router.push({ pathname: '/(tabs)/grupos/[groupId]', params: { groupId: id, bienvenida: '1' } }),
        onError: (e) => Alert.alert('No se pudo unir al grupo', friendlyServerError(e, 'Intenta de nuevo.')),
      });
    } else {
      decline.mutate(groupId, { onError: (e) => Alert.alert('No se pudo rechazar', friendlyServerError(e, 'Intenta de nuevo.')) });
    }
  }

  const scrollRef = useRef<ScrollView>(null);

  const joinGroup = useMutation({
    mutationFn: async (rawCode: string) => {
      const { data: groupId, error } = await supabase.rpc('join_group_with_code', { p_code: rawCode });
      if (error) throw error;
      if (!groupId) throw new Error('Código inválido');
      return groupId;
    },
    onSuccess: (groupId) => {
      setCode('');
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      router.push({ pathname: '/(tabs)/grupos/[groupId]', params: { groupId, bienvenida: '1' } });
    },
    onError: (e) => Alert.alert('No se pudo unir al grupo', e instanceof Error && e.message === 'Código inválido' ? 'No encontramos ningún grupo con ese código. Revísalo e intenta de nuevo.' : friendlyServerError(e, 'Intenta de nuevo.')),
  });

  const my = (groups ?? []).filter((g) => g.group_members.some((m: { user_id: string }) => m.user_id === userId));
  const { data: week, isLoading: weekLoading } = useMyGroupsWeek(my, userId);
  const christmas = useChristmas();
  const { data: trees } = useMyGroupTrees(christmas);

  return (
    <KeyboardSafe className="flex-1">
      <HeaderLight />
      <ScrollView {...PULL_SCROLL} refreshControl={pull} ref={scrollRef} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} className="flex-1" contentContainerClassName="p-5 pt-3" contentContainerStyle={{ paddingBottom: tabSpace }}>
      <PullBaifo refreshing={pull.props.refreshing} />
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <View className="flex-1">
          <ScreenTitle>Comunidad</ScreenTitle>
        </View>
        {seg === 'grupos' ? (
        <Press accessibilityRole="button" accessibilityLabel="Crear un grupo nuevo" haptic="light" onPress={() => router.push('/(tabs)/grupos/nuevo')} className="bg-purple-deep items-center justify-center" style={{ width: 42, height: 42, borderRadius: 21 }}>
          <Plus size={20} color="#fff" />
        </Press>
        ) : <View style={{ height: 42 }} />}
      </View>
      <Segmented
        value={seg}
        onChange={setSeg}
        options={[
          { key: 'grupos', label: 'Grupos' },
          { key: 'ranking', label: 'Ranking' },
          { key: 'amigos', label: 'Amigos', dot: pendingFriends > 0, a11yLabel: pendingFriends > 0 ? `Amigos, ${pendingFriends} ${pendingFriends === 1 ? 'solicitud' : 'solicitudes'}` : 'Amigos' },
        ]}
      />

      {seg === 'ranking' && <RankingBody embedded initialView={params.vista === 'amigos' ? 'amigos' : 'global'} onInvite={() => setSeg('amigos')} />}
      {seg === 'amigos' && <AmigosBody />}

      {seg === 'grupos' && (<>
      <Text className="text-muted-light dark:text-muted-dark mb-4" style={typo.body}>
        Camina, comparte y gana en equipo
      </Text>

      {(invites ?? []).length > 0 && (
        <Glass className="rounded-3xl overflow-hidden mb-4" style={{ borderColor: dark ? 'rgba(245,198,69,0.45)' : '#F0D9A0', borderWidth: 1 }}>
          <Text className="px-4 pt-3.5 pb-1 text-[13px] font-extrabold text-warn-deep dark:text-warn-soft">
            {invites!.length === 1 ? 'Te invitaron a un grupo' : `Te invitaron a ${invites!.length} grupos`}
          </Text>
          {invites!.map((inv, i) => (
            <View key={inv.group_id} className="flex-row items-center px-4 py-3 border-line-light dark:border-line-dark" style={{ gap: 10, borderTopWidth: i === 0 ? 0 : 1 }}>
              <View className="flex-1">
                <Text className="text-[14.5px] font-semibold text-text-light dark:text-text-dark" numberOfLines={1}>{inv.group_name}</Text>
                <Text className="text-[12.5px] text-muted-light dark:text-muted-dark" numberOfLines={1}>
                  {inv.inviter_name ?? 'Un amigo'} · {inv.member_count} {inv.member_count === 1 ? 'miembro' : 'miembros'}
                </Text>
              </View>
              <Press accessibilityRole="button" accessibilityLabel={`Unirme a ${inv.group_name}`} disabled={accept.isPending} onPress={() => answerInvite(inv.group_id, true)} className="bg-aqua-deep rounded-full px-3.5 py-2">
                <Text className="text-white text-xs font-bold">Unirme</Text>
              </Press>
              <Press accessibilityRole="button" accessibilityLabel={`Rechazar la invitación a ${inv.group_name}`} disabled={decline.isPending} onPress={() => answerInvite(inv.group_id, false)} className="rounded-full px-3.5 py-2 border border-line-light dark:border-line-dark">
                <Text className="text-muted-light dark:text-muted-dark text-xs font-bold">No</Text>
              </Press>
            </View>
          ))}
        </Glass>
      )}

      {isLoading && (
        // Misma forma y alto que la tarjeta de un grupo (nombre, meta de la semana y caras): al llegar los grupos nada se corre.
        <SkeletonGroup style={{ gap: 12, marginBottom: 28 }}>
          {[0, 1].map((i) => (
            <Glass key={i} className="rounded-3xl p-4 gap-3">
              <View className="flex-row items-center gap-3">
                <Skeleton width={44} height={44} radius={14} />
                <View style={{ flex: 1, gap: 6 }}>
                  <Skeleton width="55%" height={14} />
                  <Skeleton width="35%" height={11} />
                </View>
              </View>
              <View className="gap-1.5">
                <Skeleton height={12} width="100%" />
                <Skeleton height={6} radius={3} />
              </View>
              <View className="flex-row">
                {[0, 1, 2].map((j) => <Skeleton key={j} width={28} height={28} radius={14} style={{ marginLeft: j === 0 ? 0 : -8 }} />)}
              </View>
            </Glass>
          ))}
        </SkeletonGroup>
      )}

      {isError && !groups && (
        <View className="mb-7">
          <EmptyState mascot="confundido"
            title="No pudimos cargar"
            text="Revisa tu conexión e intenta de nuevo."
            actionLabel="Reintentar"
            onAction={() => refetch()}
          />
        </View>
      )}

      {!isLoading && !(isError && !groups) && my.length === 0 && (
        <View className="mb-7">
          <EmptyState
            title="Caminar en grupo rinde más"
            text="Suman pasos juntos, se miden en el ranking y arman desafíos con Puntos. Crea tu grupo o únete con el código de un amigo."
            actionLabel="Crear un grupo"
            onAction={() => router.push('/(tabs)/grupos/nuevo')}
          />
        </View>
      )}

      {my.length > 0 && (
        <>
          <View className="gap-3 mb-7">
            {my.map((g) => {
              const w = week?.[g.id];
              const target = g.challenge_target ?? 0;
              const progress = target > 0 && w ? Math.min(1, w.total / target) : 0;
              const count = g.group_members.length;
              return (
                <Press
                  key={g.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${g.name}, ${count} ${count === 1 ? 'miembro' : 'miembros'}${w?.myRank ? `, vas ${w.myRank}.º` : ''}`}
                  onPress={() => router.push({ pathname: '/(tabs)/grupos/[groupId]', params: { groupId: g.id } })}
                  className="rounded-3xl p-4 gap-3 overflow-hidden"
                >
                  {/* El color de la tarjeta es el fondo que se eligió para el grupo. */}
                  <LinearGradient pointerEvents="none" colors={groupGradient(g.background)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                  {(g as { banner_url?: string | null }).banner_url ? (
                    // Con portada: la foto difuminada de fondo (el detalle se ve adentro del grupo) y un velo para que se lea.
                    <>
                      <Image source={{ uri: (g as { banner_url?: string | null }).banner_url! }} cachePolicy="memory-disk" transition={180} contentFit="cover" blurRadius={18} style={{ position: 'absolute', top: -10, left: -10, right: -10, bottom: -10 }} />
                      <LinearGradient pointerEvents="none" colors={['rgba(10,6,20,0.35)', 'rgba(10,6,20,0.6)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                    </>
                  ) : null}
                  <View className="flex-row items-center gap-3">
                    {/* Si el grupo tiene foto, va en el mismo cuadrado redondeado de los íconos. */}
                    <AvatarImage
                      uri={g.photo_url}
                      style={{ width: 44, height: 44, borderRadius: 44 * 0.32, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.35)' }}
                      fallback={<IconBubble icon={Users} tone="aqua" size={44} />}
                    />
                    <View className="flex-1">
                      <Text className="text-white font-bold text-[15px]" numberOfLines={1}>{g.name}</Text>
                      <Text className="text-auth-muted text-xs">
                        {count} {count === 1 ? 'miembro' : 'miembros'}
                        {w && w.walkedToday > 0 ? ` · ${w.walkedToday} ${w.walkedToday === 1 ? 'caminó' : 'caminaron'} hoy` : ''}
                      </Text>
                    </View>
                    {w?.myRank != null && count > 1 && (
                      <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: 'rgba(98,240,182,0.16)' }}>
                        <Text className="text-xs font-bold" style={{ color: colors.mint }}>Vas {w.myRank}.º</Text>
                      </View>
                    )}
                  </View>

                  {/* Mientras llega la semana, se guarda el mismo lugar (meta y caras) para que las tarjetas no crezcan de golpe. */}
                  {!w && weekLoading && (
                    <>
                      <View className="gap-1.5">
                        <View className="flex-row justify-between items-center">
                          <Text className="text-auth-muted text-xs">{target > 0 ? 'Meta de la semana' : 'Pasos de la semana'}</Text>
                          <Skeleton onDark width={target > 0 ? 96 : 48} height={12} radius={6} />
                        </View>
                        {target > 0 && <View className="h-1.5 rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }} />}
                      </View>
                      <View className="flex-row">
                        {Array.from({ length: Math.min(count, 4) }, (_, i) => (
                          <Skeleton key={i} onDark width={28} height={28} radius={14} style={{ marginLeft: i === 0 ? 0 : -8, borderWidth: 2, borderColor: colors.authBg }} />
                        ))}
                      </View>
                    </>
                  )}

                  {w && (
                    target > 0 ? (
                      <View className="gap-1.5">
                        <View className="flex-row justify-between">
                          <Text className="text-auth-muted text-xs">Meta de la semana</Text>
                          <Text className="text-white text-xs font-bold">
                            {w.total.toLocaleString('es-BO')} / {target.toLocaleString('es-BO')}
                          </Text>
                        </View>
                        <View className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
                          <View className="h-full rounded-full" style={{ width: `${progress * 100}%`, backgroundColor: colors.mint }} />
                        </View>
                      </View>
                    ) : (
                      <View className="flex-row justify-between">
                        <Text className="text-auth-muted text-xs">Pasos de la semana</Text>
                        <Text className="text-white text-xs font-bold">{w.total.toLocaleString('es-BO')}</Text>
                      </View>
                    )
                  )}

                  {w && w.avatars.length > 0 && (
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row">
                        {w.avatars.map((a, i) => (
                          <View
                            key={a.id}
                            className="w-7 h-7 rounded-full items-center justify-center overflow-hidden"
                            style={{ marginLeft: i === 0 ? 0 : -8, borderWidth: 2, borderColor: colors.authBg, backgroundColor: i % 2 ? '#C6A2F5' : colors.mint }}
                          >
                            <AvatarImage
                              uri={a.photoUrl}
                              style={{ width: '100%', height: '100%' }}
                              fallback={<Text className="text-[12px] font-bold" style={{ color: colors.authBg }}>{(a.name || 'C')[0]?.toUpperCase()}</Text>}
                            />
                          </View>
                        ))}
                        {count > w.avatars.length && (
                          <Text className="text-auth-muted text-xs self-center ml-1.5">+{count - w.avatars.length}</Text>
                        )}
                      </View>
                      <View className="flex-row items-center" style={{ gap: 8 }}>
                        {target > 0 && progress >= 1 && (
                          <Text className="text-xs font-bold" style={{ color: colors.mint }}>¡Meta cumplida!</Text>
                        )}
                        {christmas && trees?.[g.id] ? <TreeChip tree={trees[g.id]} /> : null}
                      </View>
                    </View>
                  )}
                </Press>
              );
            })}
          </View>
        </>
      )}

      {/* Unirse con código y crear grupo: dos tarjetas con el mismo estilo que el resto de la pantalla. */}
      <Glass className="rounded-3xl p-4 mb-3">
        <View className="flex-row items-center" style={{ gap: 12, marginBottom: 12 }}>
          <IconBubble icon={Hash} tone="aqua" size={38} />
          <View className="flex-1">
            <Text accessibilityRole="header" className="text-[14.5px] font-bold text-text-light dark:text-text-dark">¿Te invitaron a un grupo?</Text>
            <Text className="text-[12.5px] text-muted-light dark:text-muted-dark">Entra con el código o el link que te pasaron.</Text>
          </View>
        </View>
        <View className="flex-row items-center rounded-2xl bg-purple-light-light dark:bg-purple-light-dark" style={{ paddingLeft: 14, paddingRight: 6, paddingVertical: 6, gap: 8 }}>
          <TextInput
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="Código"
            placeholderTextColor={dark ? colors.dark.muted : colors.light.muted}
            accessibilityLabel="Código de invitación"
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={8}
            returnKeyType="go"
            onSubmitEditing={() => code.length >= 6 && joinGroup.mutate(code)}
            // El campo está al final de la lista: al abrir el teclado se baja la lista para que quede a la vista.
            onFocus={() => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 300)}
            className="flex-1 text-text-light dark:text-text-dark"
            style={{ fontSize: 17, fontWeight: '800', letterSpacing: 3, paddingVertical: 8, minWidth: 0 }}
          />
          <Press
            accessibilityRole="button"
            accessibilityLabel="Unirme con el código"
            haptic="light"
            onPress={() => code.length >= 6 && joinGroup.mutate(code)}
            disabled={joinGroup.isPending || code.length < 6}
            className="bg-aqua-deep rounded-xl items-center justify-center"
            style={{ paddingHorizontal: 18, height: 42, opacity: code.length < 6 ? 0.45 : 1 }}
          >
            {joinGroup.isPending ? <Spinner color="#fff" /> : <Text className="text-white font-extrabold" style={{ fontSize: 14 }}>Unirme</Text>}
          </Press>
        </View>
      </Glass>
      <Glass className="rounded-3xl overflow-hidden">
        <Press accessibilityRole="button" accessibilityLabel="Crear un grupo nuevo" onPress={() => router.push('/(tabs)/grupos/nuevo')} feedback="row" className="flex-row items-center p-4" style={{ gap: 12 }}>
          <IconBubble icon={Plus} tone="purple" size={38} />
          <View className="flex-1">
            <Text className="text-[14.5px] font-bold text-text-light dark:text-text-dark">Crear un grupo nuevo</Text>
            <Text className="text-[12.5px] text-muted-light dark:text-muted-dark">Arma tu grupo y suma a tus amigos</Text>
          </View>
          <ChevronRight size={14} color={dark ? colors.dark.muted : colors.light.muted} />
        </Press>
      </Glass>
      </>)}
      </ScrollView>
    </KeyboardSafe>
  );
}
