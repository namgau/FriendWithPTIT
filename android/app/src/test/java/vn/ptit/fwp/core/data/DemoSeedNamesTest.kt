package vn.ptit.fwp.core.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

class DemoSeedNamesTest {
    @Test
    fun seedNamesReplaceEachLegacyNickname() {
        val profiles = DemoSeed.profiles.associateBy { it.id }
        assertEquals(20, profiles.size)
        assertEquals(profiles.keys, DemoSeed.legacyNicknames.keys)
        DemoSeed.legacyNicknames.forEach { (id, oldNickname) ->
            assertFalse(profiles.getValue(id).nickname == oldNickname)
        }
        assertEquals("Bảo Trâm", profiles.getValue("p12").nickname)
        assertEquals("Phương Thảo", profiles.getValue("p16").nickname)
        assertEquals("Diệu Linh", profiles.getValue("p18").nickname)
    }

    @Test
    fun newSeedMessagesAndNotificationsDoNotUseLegacyNames() {
        val text = DemoSeed.messages(1_800_000_000_000L).map { it.text } +
            DemoSeed.notifications(1_800_000_000_000L).flatMap { listOf(it.title, it.body) }
        DemoSeed.legacyNicknames.values.forEach { legacy ->
            assertFalse(text.any { legacy in it })
        }
    }
}
