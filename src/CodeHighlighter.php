<?php
/**
 * Code Highlighter plugin for Craft CMS 5.x
 *
 * Lightweight syntax highlighting using Prism.js
 *
 * @link      https://lindemannrock.com
 * @copyright Copyright (c) 2025-2026 LindemannRock
 */

namespace lindemannrock\codehighlighter;

use Craft;
use craft\base\Model;
use craft\base\Plugin;
use craft\events\CreateTwigEvent;
use craft\events\RegisterComponentTypesEvent;
use craft\services\Fields;
use craft\web\twig\variables\CraftVariable;
use craft\web\View;
use lindemannrock\base\helpers\PluginHelper;
use lindemannrock\codehighlighter\fields\CodeHighlighterField;
use lindemannrock\codehighlighter\models\CodeValue;
use lindemannrock\codehighlighter\models\Settings;
use lindemannrock\codehighlighter\services\AssetService;
use lindemannrock\codehighlighter\services\PrismService;
use lindemannrock\codehighlighter\twigextensions\CodeHighlighterTwigExtension;
use lindemannrock\codehighlighter\variables\CodeHighlighterVariable;
use Twig\Extension\EscaperExtension;
use Twig\Runtime\EscaperRuntime;
use yii\base\Event;

/**
 * Code Highlighter Plugin
 *
 * @author    LindemannRock
 * @package   CodeHighlighter
 * @since     5.0.0
 *
 * @property-read PrismService $prism
 * @property-read AssetService $assets
 * @property-read Settings $settings
 * @method Settings getSettings()
 */
class CodeHighlighter extends Plugin
{
    /**
     * @var CodeHighlighter|null Singleton plugin instance
     */
    public static ?CodeHighlighter $plugin = null;

    /**
     * @var string Plugin schema version for migrations
     */
    public string $schemaVersion = '1.0.0';

    /**
     * @var bool Whether the plugin exposes a control panel settings page
     */
    public bool $hasCpSettings = true;

    /**
     * @var bool No CP section needed
     */
    public bool $hasCpSection = false;

    public static function config(): array
    {
        return [
            'components' => [
                'prism' => PrismService::class,
                'assets' => AssetService::class,
            ],
        ];
    }

    public function init(): void
    {
        parent::init();
        self::$plugin = $this;

        // Bootstrap the base plugin helper
        PluginHelper::bootstrap($this, 'codeHelper', [], [], [
            'installExperience' => [
                'headline' => Craft::t('code-highlighter', 'Code Highlighter'),
                'body' => Craft::t('code-highlighter', 'Manage Prism.js settings and code field behavior from the plugin settings area.'),
                'ctaLabel' => Craft::t('code-highlighter', 'Open Code Highlighter'),
                'ctaUrl' => 'settings/plugins/code-highlighter',
                'redirectUri' => 'settings/plugins/code-highlighter',
                'confettiPreset' => 'surprise',
            ],
        ]);

        // Register Twig extension
        Craft::$app->view->registerTwigExtension(new CodeHighlighterTwigExtension());

        Event::on(View::class, View::EVENT_AFTER_CREATE_TWIG, static function(CreateTwigEvent $event): void {
            // Twig moved safe-class registration to the runtime in 3.10.
            $escaper = class_exists(EscaperRuntime::class)
                ? $event->twig->getRuntime(EscaperRuntime::class)
                : $event->twig->getExtension(EscaperExtension::class);
            $escaper->addSafeClass(CodeValue::class, ['html']);
        });

        // Register Twig variable
        Event::on(
            CraftVariable::class,
            CraftVariable::EVENT_INIT,
            function(Event $event) {
                $variable = $event->sender;
                $variable->set('codeHighlighter', CodeHighlighterVariable::class);
            }
        );

        // Register field type
        Event::on(
            Fields::class,
            Fields::EVENT_REGISTER_FIELD_TYPES,
            function(RegisterComponentTypesEvent $event) {
                $event->types[] = CodeHighlighterField::class;
            }
        );

        Craft::info('Code Highlighter plugin loaded', __METHOD__);
    }

    protected function createSettingsModel(): ?Model
    {
        return new Settings();
    }

    /**
     * @inheritdoc
     */
    protected function settingsHtml(): ?string
    {
        return Craft::$app->view->renderTemplate(
            'code-highlighter/settings',
            [
                'settings' => $this->getSettings(),
                'plugin' => $this,
            ]
        );
    }
}
