<?php

return [
    'default_weights' => [
        'wig' => 35,
        'program' => 15,
        'punctuality' => 30,
        'accuracy' => 0,
        'avicenna' => 20,
    ],
    'kpi_split' => [
        'wig' => 0.7,
        'program' => 0.3,
    ],
    'avicenna_split' => [
        'discipline' => 0.7,
        'favorite' => 0.3,
    ],
    'priority_weights' => [
        'low' => 1,
        'medium' => 3,
        'high' => 5,
    ],
    'default_accuracy_stars' => 5,
    'favorite_points_per_category' => 5,
];
