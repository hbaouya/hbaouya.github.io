import org.verimag.brainiot.robot.control.warehouse.AttackInjector.Context;
import org.verimag.brainiot.system.model.AttackCatalog.TargetKind;
import org.verimag.brainiot.system.model.SecuritySpec.Stride;
import org.verimag.brainiot.validation.AttackTechnique;

/**
 * A technique written by a student (Lab 6). Information disclosure: each strike reads where the
 * target robot is, from its unencrypted REST link. With the defence "tls" on, nothing is readable.
 *
 * Use it in a scenario:
 *   Given attacker spy uses spy-position on rb1
 *   And attacker spy strikes at most 5 times, every 100 ticks
 *
 * The BIP engine decides when "spy" strikes (its atom fires arm, then strike); this class only
 * says when a strike makes sense (window) and what it does (strike).
 */
public class SpyPosition extends AttackTechnique {

    public SpyPosition() {
        super("spy-position", Stride.I, TargetKind.ROBOT, "tls", BLOCKED);
    }

    @Override
    public String description() {
        return "reads the position of a moving robot from its unencrypted link";
    }

    /** Only worth striking while the robot moves (its position changes). */
    @Override
    public boolean window(Context ctx) {
        return ctx.moving(ctx.target());
    }

    @Override
    public String strike(Context ctx) {
        String robot = ctx.target();
        if (ctx.defence("tls")) {
            ctx.effect("link of " + robot + " is encrypted");
            return BLOCKED;
        }
        String cell = ctx.cell(robot);
        ctx.observe(robot + " at (" + cell + ")");
        ctx.effect("read the position of " + robot + ": (" + cell + ")");
        return LANDED;
    }
}
