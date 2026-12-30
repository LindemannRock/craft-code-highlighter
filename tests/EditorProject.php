<?php

/** @copyright Copyright (c) 2026 LindemannRock */

declare(strict_types=1);

use craft\elements\Entry;
use craft\fieldlayoutelements\CustomField;
use craft\fieldlayoutelements\entries\EntryTitleField;
use craft\models\EntryType;
use craft\models\FieldLayout;
use craft\models\FieldLayoutTab;
use craft\models\Section;
use craft\models\Section_SiteSettings;
use lindemannrock\codehighlighter\fields\CodeHighlighterField;

if (PHP_SAPI !== "cli" || !preg_match("~^/tmp/chcp\\.[a-zA-Z0-9]{8}$~", getcwd()) || getcwd() !== ($_SERVER["CRAFT_BASE_PATH"] ?? null)) {
    throw new RuntimeException("Run via scripts/test-editor-browser.");
}
require $_SERVER["CRAFT_VENDOR_PATH"] . "/autoload.php";
$app = require $_SERVER["CRAFT_VENDOR_PATH"] . "/craftcms/cms/bootstrap/console.php";

// Read via a new Craft process so the editor cannot supply cached values.
if (isset($argv[1])) {
    $entry = Entry::find()->section('samples')->one();
    $row = (new craft\db\Query())->select('content')->from('{{%elements_sites}}')->where(['elementId' => $entry->id])->scalar();
    $result = [];
    foreach (['snippet', 'extra', 'seeded', 'zeroSeed'] as $handle) {
        $value = $entry->getFieldValue($handle);
        $result[$handle] = [
            $value?->getRaw(),
            $value?->getLanguage(),
            $entry->getFieldLayout()->getFieldByHandle($handle)->getSearchKeywords($value, $entry),
            (string)$value,
            (string)$value?->render(),
        ];
    }
    $app->search->indexElementIfQueued($entry->id, $entry->siteId);
    $hits = Entry::find()->section('samples')->search('snippet:editorprobe')->exists();
    echo json_encode([$result, json_decode($row, true), $hits]);
    return;
}

function checkSave(bool $ok, yii\base\Model $model): void
{
    if (!$ok) {
        throw new Exception(json_encode($model->errors));
    }
}

$layout = new FieldLayout(['type' => Entry::class]);
$tab = new FieldLayoutTab(['name' => 'Content']);
$tab->setLayout($layout);
$elements = [new EntryTitleField(['required' => true])];
foreach (['snippet' => '', 'extra' => '', 'seeded' => '42', 'zeroSeed' => '0'] as $handle => $default) {
    $field = new CodeHighlighterField([
        'name' => ucfirst($handle),
        'handle' => $handle,
        'language' => $handle === 'seeded' ? 'json' : 'javascript',
        'availableLanguages' => ['javascript', 'json', 'css', 'scss', 'php'],
        'lineNumbers' => $handle === 'snippet',
        'showLanguageDropdown' => $default === '',
        'defaultValue' => $default,
        'wordWrap' => $handle === 'seeded',
        'searchable' => true,
    ]);
    checkSave($app->fields->saveField($field), $field);
    $elements[] = new CustomField($field, ['required' => $handle === 'snippet']);
}
$tab->setElements($elements);
$layout->setTabs([$tab]);
$type = new EntryType(['name' => 'Sample', 'handle' => 'sample', 'hasTitleField' => true]);
$type->setFieldLayout($layout);
checkSave($app->entries->saveEntryType($type), $type);
$section = new Section(['name' => 'Samples', 'handle' => 'samples', 'type' => Section::TYPE_CHANNEL]);
$section->setEntryTypes([$type]);
$section->setSiteSettings([new Section_SiteSettings([
    'siteId' => $app->sites->primarySite->id,
    'enabledByDefault' => true,
    'hasUrls' => true,
    'uriFormat' => 'samples/{slug}',
])]);
checkSave($app->entries->saveSection($section), $section);
$entry = new Entry([
    'sectionId' => $section->id,
    'typeId' => $type->id,
    'authorId' => $app->users->getUserByUsernameOrEmail('editor')->id,
    'title' => 'Example',
    'slug' => 'example',
    'enabled' => true,
    'enabledForSite' => true,
]);
$entry->setFieldValue('snippet', 'let answer = 42;');
$entry->setFieldValue('extra', "\n猫 & <b>\n\n");
$entry->setFieldValue('seeded', '0');
checkSave($app->elements->saveElement($entry), $entry);
file_put_contents('entry', (string)$entry->id);
$entry->setScenario(Entry::SCENARIO_LIVE);
$entry->setFieldValue('snippet', ['code' => '', 'language' => 'json']);
if ($entry->validate() || !$entry->hasErrors('snippet')) {
    throw new RuntimeException('A required snippet must reject an empty submission.');
}
