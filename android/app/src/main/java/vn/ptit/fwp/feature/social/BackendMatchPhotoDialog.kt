package vn.ptit.fwp.feature.social

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.Alignment
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import vn.ptit.fwp.core.data.displayProfile
import vn.ptit.fwp.core.data.photoBlurLevel
import vn.ptit.fwp.core.data.photoRevealed
import vn.ptit.fwp.core.data.remote.SocialMatchDto
import vn.ptit.fwp.core.design.ProfilePhoto

/** Uses current match state on every recomposition, including withdrawn consent. */
@Composable
internal fun BackendMatchPhotoDialog(match: SocialMatchDto, onDismiss: () -> Unit) {
    val profile = match.displayProfile()
    val photos = profile.photos.ifEmpty { listOfNotNull(profile.photoUrl) }
    var selected by remember(match.id) { mutableIntStateOf(0) }
    val index = selected.coerceIn(0, (photos.size - 1).coerceAtLeast(0))
    val revealed = match.photoRevealed()
    Dialog(onDismissRequest = onDismiss, properties = DialogProperties(usePlatformDefaultWidth = false)) {
        Surface(Modifier.fillMaxWidth().padding(16.dp).heightIn(max = 740.dp), shape = RoundedCornerShape(24.dp)) {
            Column(Modifier.verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(profile.nickname, style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f))
                    IconButton(onClick = onDismiss) { Icon(Icons.Rounded.Close, "Đóng album") }
                }
                ProfilePhoto(profile.copy(photoUrl = photos.getOrNull(index)),
                    Modifier.fillMaxWidth().height(380.dp), blurLevel = match.photoBlurLevel(), revealed = revealed,
                    showAnonymousHint = false, showAnonBadge = false, showGradient = false)
                if (photos.size > 1) LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    itemsIndexed(photos) { i, url ->
                        OutlinedButton(onClick = { selected = i }, contentPadding = PaddingValues(3.dp),
                            modifier = Modifier.width(66.dp).height(78.dp),
                            colors = ButtonDefaults.outlinedButtonColors(containerColor = if (i == index) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surface)) {
                            ProfilePhoto(profile.copy(photoUrl = url), Modifier.fillMaxSize(),
                                blurLevel = match.photoBlurLevel(), revealed = revealed,
                                shape = RoundedCornerShape(10.dp), showAnonymousHint = false, showAnonBadge = false, showGradient = false)
                        }
                    }
                }
                if (photos.isNotEmpty()) Text("Ảnh ${index + 1}/${photos.size}", style = MaterialTheme.typography.labelMedium)
                Text(if (revealed) "Ảnh gốc đã mở rõ hoàn toàn" else "Ảnh rõ dần theo cuộc trò chuyện. Cần ít nhất 15 tin mỗi người và cả hai đồng ý chia sẻ.", style = MaterialTheme.typography.bodySmall)
            }
        }
    }
}
