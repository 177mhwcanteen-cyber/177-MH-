package in.mh177.canteen;

import android.accessibilityservice.AccessibilityService;
import android.view.accessibility.AccessibilityEvent;

/** ⏻ 06-12-2026 (विक्रम जी: "ऐप से फोन रीस्टार्ट"): आम ऐप फोन रीस्टार्ट नहीं कर सकता — सिर्फ़ यह सेवा (सुलभता अनुमति मिलने पर)
 *  फोन का पावर-मेन्यू खोलती है, वहाँ "Restart" दबाना होता है। यह सेवा स्क्रीन का कुछ भी पढ़ती/भेजती नहीं — सिर्फ़ यही एक काम। */
public class PowerA11yService extends AccessibilityService {
    static PowerA11yService inst;
    @Override protected void onServiceConnected() { super.onServiceConnected(); inst = this; }
    @Override public void onAccessibilityEvent(AccessibilityEvent e) { }
    @Override public void onInterrupt() { }
    @Override public void onDestroy() { inst = null; super.onDestroy(); }
    @Override public boolean onUnbind(android.content.Intent i) { inst = null; return super.onUnbind(i); }
    static boolean powerMenu() { PowerA11yService s = inst; return s != null && s.performGlobalAction(GLOBAL_ACTION_POWER_DIALOG); }
}
