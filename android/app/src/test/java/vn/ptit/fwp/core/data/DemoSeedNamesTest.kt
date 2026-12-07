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
}
